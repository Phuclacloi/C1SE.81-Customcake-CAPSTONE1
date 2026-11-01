"use client";

import React, { useState } from "react";

// ----------------------------------------------------------------------------
// INTERFACES & AUDIT RECORD TYPES
// ----------------------------------------------------------------------------
export interface AuditEvent {
  id: string;
  timestamp: string;
  operatorName: string;
  operatorRole: string;
  operatorAvatar: string;
  operatorBadgeBg: string;
  operatorBadgeText: string;
  action: string;
  targetItem: string;
  targetCategory: "Order" | "Payment" | "QA" | "Pricing" | "Kitchen" | "Voucher" | "System";
  status: "SUCCESS" | "WARNING" | "INFO";
  payload: Record<string, any>;
}

export default function AdminAuditView() {
  // 1. Initial chronological operational log (append-only ledger)
  const [auditLogs] = useState<AuditEvent[]>([
    {
      id: "LOG-0881",
      timestamp: "08/10/2026 14:22:05",
      operatorName: "Nguyen Huu Phuc",
      operatorRole: "Sales Staff [NV-BH]",
      operatorAvatar: "NP",
      operatorBadgeBg: "bg-[#4C0816]/10",
      operatorBadgeText: "text-[#4C0816]",
      action: "Approved Custom 2-Tier Order for Baking",
      targetItem: "Order #CC-2609-881",
      targetCategory: "Order",
      status: "SUCCESS",
      payload: {
        eventId: "EVT-881-APPR",
        orderCode: "#CC-2609-881",
        customer: "Thạch Hoài Trang",
        feasibilityScore: 0.96,
        operator: "Nguyen Huu Phuc (NV-BH)",
        workstation: "Front Desk S-01",
        approvedAt: "2026-10-08T14:22:05+07:00",
        assignedStation: "Kitchen Deck Oven Bay 1 (K-01)",
        specification: "2-Tier Valrhona Chocolate (16cm+20cm)",
      },
    },
    {
      id: "LOG-0880",
      timestamp: "08/10/2026 14:15:32",
      operatorName: "System Gateway",
      operatorRole: "VietQR SePay Webhook",
      operatorAvatar: "💳",
      operatorBadgeBg: "bg-emerald-100",
      operatorBadgeText: "text-emerald-800",
      action: "Payment Reconciled & Order Auto-Verified",
      targetItem: "Invoice #INV-CC-881",
      targetCategory: "Payment",
      status: "SUCCESS",
      payload: {
        eventId: "EVT-880-PAY",
        provider: "SePay Webhook Engine",
        bank: "VPBank",
        traceId: "TXID-8891440212-VN",
        amountReceived: 858000,
        currency: "VND",
        orderMatch: "#CC-2609-881",
        settlementStatus: "AUTO_MATCHED_100_PERCENT",
      },
    },
    {
      id: "LOG-0879",
      timestamp: "08/10/2026 13:48:10",
      operatorName: "Le Thi Lan Anh",
      operatorRole: "Cake Decorator [NV-DECOR]",
      operatorAvatar: "LA",
      operatorBadgeBg: "bg-[#71594D]/10",
      operatorBadgeText: "text-[#71594D]",
      action: "Uploaded 2 Mandatory QA Verification Photos",
      targetItem: "Order #CC-2609-872",
      targetCategory: "QA",
      status: "SUCCESS",
      payload: {
        eventId: "EVT-879-QA",
        decorator: "Le Thi Lan Anh (NV-DECOR)",
        orderCode: "#CC-2609-872",
        station: "Decor Studio Bay 2 (D-02)",
        photos: [
          "/images/cakes/cake_001_15789855.jpg",
          "/images/cakes/cake_002_15659580.jpg",
        ],
        qaPassed: true,
        inspectionCriteria: {
          pipingIntegrity: "Passed",
          colorMatch: "Passed (100% Pastel Pink)",
          refrigerationTemp: "4.2°C",
        },
      },
    },
    {
      id: "LOG-0878",
      timestamp: "08/10/2026 12:30:15",
      operatorName: "Admin Owner",
      operatorRole: "Bakery Executive",
      operatorAvatar: "AD",
      operatorBadgeBg: "bg-[#B45309]/10",
      operatorBadgeText: "text-[#B45309]",
      action: "Modified Cake Base Price Matrix (Size 20cm)",
      targetItem: "Pricing Matrix v2.8",
      targetCategory: "Pricing",
      status: "SUCCESS",
      payload: {
        eventId: "EVT-878-PRICING",
        operator: "Admin Owner",
        category: "Cake Size Dimension",
        item: "Single 20cm Celebration (Grand Party)",
        oldBasePrice: 330000,
        newBasePrice: 350000,
        marginFloor: "72.4%",
        broadcastChannel: "Storefront Realtime Sync",
      },
    },
    {
      id: "LOG-0877",
      timestamp: "08/10/2026 11:05:40",
      operatorName: "Tran Dinh Minh",
      operatorRole: "Master Baker [NV-BEP]",
      operatorAvatar: "TM",
      operatorBadgeBg: "bg-[#B45309]/10",
      operatorBadgeText: "text-[#B45309]",
      action: "Transitioned Sponge to Baking Kanban Deck",
      targetItem: "Task #BEP-042",
      targetCategory: "Kitchen",
      status: "SUCCESS",
      payload: {
        eventId: "EVT-877-BAKE",
        baker: "Tran Dinh Minh (NV-BEP)",
        task: "Task #BEP-042",
        orderCode: "#CC-2609-879",
        spongeFlavor: "Kyoto Uji Matcha Organic",
        deckOvenAssigned: "Deck #2 (165°C)",
        estimatedBakeTime: "45 mins",
      },
    },
    {
      id: "LOG-0876",
      timestamp: "08/10/2026 10:12:00",
      operatorName: "Admin Owner",
      operatorRole: "Bakery Executive",
      operatorAvatar: "AD",
      operatorBadgeBg: "bg-[#B45309]/10",
      operatorBadgeText: "text-[#B45309]",
      action: "Created Promotional Voucher Code: BIRTHDAY15",
      targetItem: "Voucher BIRTHDAY15",
      targetCategory: "Voucher",
      status: "SUCCESS",
      payload: {
        eventId: "EVT-876-VOUCHER",
        code: "BIRTHDAY15",
        discountRate: "15% OFF Cake Only",
        maxRedemptions: 100,
        expiryDate: "2026-10-15",
        marginProtectionFloor: "72.0%",
      },
    },
    {
      id: "LOG-0875",
      timestamp: "08/10/2026 09:15:22",
      operatorName: "Nguyen Huu Phuc",
      operatorRole: "Sales Staff [NV-BH]",
      operatorAvatar: "NP",
      operatorBadgeBg: "bg-[#4C0816]/10",
      operatorBadgeText: "text-[#4C0816]",
      action: "Requested Delivery Time Adjustment (Rush Slot)",
      targetItem: "Order #CC-2609-879",
      targetCategory: "Order",
      status: "WARNING",
      payload: {
        eventId: "EVT-875-ADJUST",
        operator: "Nguyen Huu Phuc (NV-BH)",
        orderCode: "#CC-2609-879",
        clientPhone: "0905112233",
        requestedDueTime: "15:45 (Brought forward 30m)",
        bakerApproval: "Pending Deck Oven Slot verification",
      },
    },
    {
      id: "LOG-0874",
      timestamp: "08/10/2026 07:30:00",
      operatorName: "System Scheduler",
      operatorRole: "Atelier Cron Engine",
      operatorAvatar: "⚙️",
      operatorBadgeBg: "bg-blue-100",
      operatorBadgeText: "text-blue-800",
      action: "Automated Kitchen Workstation Day Opening",
      targetItem: "Central Bay K-01",
      targetCategory: "System",
      status: "SUCCESS",
      payload: {
        eventId: "EVT-874-INIT",
        job: "EOD_RESET_AND_DAY_START",
        location: "439 Phan Châu Trinh, Đà Nẵng",
        dailyCapacityCeiling: 20,
        activeStaffAccounts: 6,
        posDrawerOpeningFloat: 500000,
      },
    },
  ]);

  // 2. Filter & search states
  const [operatorFilter, setOperatorFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // 3. Modal States
  const [selectedPayloadLog, setSelectedPayloadLog] = useState<AuditEvent | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<"json" | "csv">("json");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 4. Filtering logic
  const filteredLogs = auditLogs.filter((log) => {
    const matchesSearch =
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.operatorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.targetItem.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.timestamp.includes(searchQuery);

    if (!matchesSearch) return false;

    if (operatorFilter !== "ALL") {
      if (operatorFilter === "ADMIN" && !log.operatorRole.includes("Bakery Executive")) return false;
      if (operatorFilter === "SALES" && !log.operatorRole.includes("NV-BH")) return false;
      if (operatorFilter === "BAKER" && !log.operatorRole.includes("NV-BEP")) return false;
      if (operatorFilter === "DECOR" && !log.operatorRole.includes("NV-DECOR")) return false;
      if (operatorFilter === "SYSTEM" && !log.operatorName.includes("System")) return false;
    }

    if (categoryFilter !== "ALL") {
      if (log.targetCategory !== categoryFilter) return false;
    }

    return true;
  });

  // Copy payload JSON
  const handleCopyPayload = (payload: any) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      showToast("✓ Copied event payload JSON to clipboard!");
    } else {
      showToast("Payload JSON ready.");
    }
  };

  // Export audit trail
  const handleDownloadAuditTrail = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(
        JSON.stringify(
          {
            auditLogTitle: "CustomCakeAI - Atelier Operations Audit Log",
            exportDate: "08/10/2026",
            totalRecords: filteredLogs.length,
            records: filteredLogs,
          },
          null,
          2
        )
      );
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `atelier_audit_trail_oct_2026.${exportFormat}`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setShowExportModal(false);
    showToast(`✓ Exported Audit Trail (${exportFormat.toUpperCase()}).`);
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
                System Security &amp; Traceability
              </span>
              <span className="text-gray-300">/</span>
              <span className="text-xs uppercase tracking-wider text-[#4C0816] font-bold px-2 py-0.5 rounded bg-[#EDCDBE]">
                Operations Audit Log
              </span>
            </div>

            <h1 className="font-headline text-2xl sm:text-3xl lg:text-[32px] text-[#4C0816] font-bold tracking-tight">
              Bakery Operations Audit Log
            </h1>

            <p className="text-xs sm:text-sm text-[#71594D] leading-relaxed">
              Immutable chronological activity trail of staff approvals, recipe pricing adjustments, kitchen task state transitions, and automated payment reconciliations.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start lg:self-center shrink-0">
            {/* Live append-only badge */}
            <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#D8F3DC] border border-[#B7E4C7] text-[#2D6A4F] text-xs font-bold whitespace-nowrap shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
              <span>Real-Time Append Stream Active</span>
            </div>

            {/* Export CTA */}
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="h-11 px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-[#FFDEA4]">download</span>
              <span>Export Audit Trail</span>
            </button>
          </div>
        </header>

        {/* =========================================================================
            2. TOP KPI SUMMARY METRIC CARDS (4 OPERATIONAL INTEGRITY CARDS)
           ========================================================================= */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Logged Events */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between gap-3 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">
                Total Logged Events (Today)
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#FFF8F4] flex items-center justify-center text-[#4C0816]">
                <span className="material-symbols-outlined text-[20px]">history</span>
              </div>
            </div>
            <div>
              <div className="font-headline text-2xl font-bold text-[#4C0816]">184 Events</div>
              <div className="flex items-center gap-1.5 mt-1 text-xs text-[#71594D]">
                <span className="text-[#2D6A4F] font-bold">+24 vs yday</span>
                <span>•</span>
                <span>Zero Anomalies</span>
              </div>
            </div>
          </div>

          {/* Card 2: Security & Price Actions */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between gap-3 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">
                Security Critical Actions
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#FFF8F4] flex items-center justify-center text-[#4C0816]">
                <span className="material-symbols-outlined text-[20px]">shield</span>
              </div>
            </div>
            <div>
              <div className="font-headline text-2xl font-bold text-[#4C0816]">6 Events</div>
              <div className="text-xs text-[#71594D] mt-1 truncate">
                Price matrix updates &amp; role credentials
              </div>
            </div>
          </div>

          {/* Card 3: Gateway Webhook Sync */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between gap-3 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">
                Gateway Webhook Sync
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#FFF8F4] flex items-center justify-center text-[#2D6A4F]">
                <span className="material-symbols-outlined text-[20px]">sync</span>
              </div>
            </div>
            <div>
              <div className="font-headline text-2xl font-bold text-[#2D6A4F]">99.98%</div>
              <div className="text-xs text-[#71594D] mt-1 truncate">
                SePay &amp; VietQR instant callbacks
              </div>
            </div>
          </div>

          {/* Card 4: Storefront Node Status */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between gap-3 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">
                Workstation Integrity
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#D8F3DC] flex items-center justify-center text-[#2D6A4F]">
                <span className="material-symbols-outlined text-[20px]">verified_user</span>
              </div>
            </div>
            <div>
              <div className="font-headline text-2xl font-bold text-[#2D6A4F]">100% Active</div>
              <div className="text-xs text-[#71594D] mt-1 truncate">
                All 5 Actor operational roles synced
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            3. AUDIT FILTER CONTROLS BAR
           ========================================================================= */}
        <section className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 flex-1">
            {/* Filter 1: Staff Operator */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] uppercase font-bold text-[#71594D]">Staff Operator:</label>
              <select
                value={operatorFilter}
                onChange={(e) => setOperatorFilter(e.target.value)}
                className="bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-3 py-2 text-xs font-semibold text-[#1D1B19] focus:outline-none focus:border-[#4C0816] cursor-pointer"
              >
                <option value="ALL">All Staff Members</option>
                <option value="ADMIN">Admin Owner (Executive)</option>
                <option value="SALES">Nguyen Huu Phuc (NV-BH)</option>
                <option value="BAKER">Tran Dinh Minh (NV-BEP)</option>
                <option value="DECOR">Le Thi Lan Anh (NV-DECOR)</option>
                <option value="SYSTEM">System &amp; Webhooks</option>
              </select>
            </div>

            {/* Filter 2: Event Type */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] uppercase font-bold text-[#71594D]">Event Category:</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-3 py-2 text-xs font-semibold text-[#1D1B19] focus:outline-none focus:border-[#4C0816] cursor-pointer"
              >
                <option value="ALL">All Event Categories</option>
                <option value="Order">Order Approvals &amp; State</option>
                <option value="Payment">Payment Webhook Matches</option>
                <option value="QA">QA Verification Photos</option>
                <option value="Pricing">Price Matrix Adjustments</option>
                <option value="Kitchen">Kitchen Baking Tasks</option>
                <option value="Voucher">Promotional Vouchers</option>
                <option value="System">System Schedulers</option>
              </select>
            </div>

            {/* Filter 3: Search Box */}
            <div className="flex flex-col gap-1 sm:col-span-2 md:col-span-1">
              <label className="text-[11px] uppercase font-bold text-[#71594D]">Search Keyword:</label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Order code, staff, or payload..."
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl pl-8 pr-3 py-2 text-xs font-medium text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
                <span className="material-symbols-outlined text-[16px] text-gray-400 absolute left-2.5 top-2.5 pointer-events-none">
                  search
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end md:self-center shrink-0 pt-2 md:pt-0">
            <span className="text-xs text-[#71594D] font-mono font-bold bg-[#F3EDE9] px-3 py-2 rounded-xl border border-[#7A3E2D]/20">
              Showing {filteredLogs.length} Events
            </span>
          </div>
        </section>

        {/* =========================================================================
            4. AUDIT ACTIVITY TABLE
           ========================================================================= */}
        <section className="w-full overflow-x-auto min-w-0 rounded-2xl border-[1.5px] border-[#7A3E2D] bg-white shadow-xs">
          <table className="w-full min-w-[950px] table-fixed border-collapse text-left">
            <colgroup>
              <col style={{ width: "17%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "28%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "9%" }} />
            </colgroup>
            <thead>
              <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-xs uppercase tracking-wider h-12 border-b border-[#7A3E2D]/40">
                <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                  TIMESTAMP
                </th>
                <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                  OPERATOR
                </th>
                <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                  ACTION PERFORMED
                </th>
                <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                  TARGET ITEM
                </th>
                <th className="px-4 py-3.5 align-middle whitespace-nowrap" scope="col">
                  STATUS
                </th>
                <th className="px-4 py-3.5 align-middle text-right whitespace-nowrap" scope="col">
                  DETAILS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/20 text-xs">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[#71594D] italic">
                    No activity logs match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FFF8F4]/80 transition-colors">
                    {/* Timestamp */}
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-[#544243]">
                        {log.timestamp}
                      </span>
                    </td>

                    {/* Operator */}
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${log.operatorBadgeBg} ${log.operatorBadgeText}`}
                        >
                          {log.operatorAvatar}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-bold text-[#1D1B19] truncate">{log.operatorName}</span>
                          <span className="text-[10px] text-[#71594D] truncate">{log.operatorRole}</span>
                        </div>
                      </div>
                    </td>

                    {/* Action Performed */}
                    <td className="px-4 py-3.5 align-middle">
                      <p className="text-xs font-medium text-[#1D1B19] leading-relaxed truncate" title={log.action}>
                        {log.action}
                      </p>
                    </td>

                    {/* Target Item */}
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      <span className="font-mono font-bold text-[#4C0816] bg-[#FFF8F4] px-2 py-0.5 rounded border border-[#7A3E2D]/20">
                        {log.targetItem}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      {log.status === "SUCCESS" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                          Success
                        </span>
                      )}
                      {log.status === "WARNING" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#B45309]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#B45309]"></span>
                          Warning
                        </span>
                      )}
                      {log.status === "INFO" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                          Info
                        </span>
                      )}
                    </td>

                    {/* Details Action Button */}
                    <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedPayloadLog(log)}
                        className="px-2.5 py-1 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] font-bold text-xs transition-colors cursor-pointer"
                      >
                        [Payload]
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </div>

      {/* =========================================================================
          POP-UP MODAL 1: EVENT JSON PAYLOAD INSPECTOR MODAL
         ========================================================================= */}
      {selectedPayloadLog && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={() => setSelectedPayloadLog(null)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Centered Modal Card */}
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col p-6 gap-4 pointer-events-auto max-h-[92vh]">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">data_object</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-lg font-bold text-[#4C0816]">
                      Audit Event Payload Inspector
                    </h3>
                    <span className="text-xs text-gray-500 font-mono font-bold">
                      {selectedPayloadLog.id} • {selectedPayloadLog.timestamp}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPayloadLog(null)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              {/* Event Metadata Banner */}
              <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-xs flex flex-col gap-1">
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Action:</span>
                  <span className="font-bold text-[#4C0816]">{selectedPayloadLog.action}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Operator:</span>
                  <span className="font-medium text-[#1D1B19]">{selectedPayloadLog.operatorName} ({selectedPayloadLog.operatorRole})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Target:</span>
                  <span className="font-mono font-bold text-[#1D1B19]">{selectedPayloadLog.targetItem}</span>
                </div>
              </div>

              {/* Monospaced JSON Block */}
              <div className="flex flex-col gap-1.5 flex-1 min-h-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
                  Event JSON Payload (Append-Only Snapshot):
                </span>
                <pre className="p-4 rounded-xl bg-[#1D1B19] text-[#E8C176] font-mono text-[11px] overflow-x-auto overflow-y-auto max-h-64 rounded-xl border border-gray-700 leading-relaxed">
                  {JSON.stringify(selectedPayloadLog.payload, null, 2)}
                </pre>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => handleCopyPayload(selectedPayloadLog.payload)}
                  className="px-4 py-2 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">content_copy</span>
                  <span>Copy Payload JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPayloadLog(null)}
                  className="px-6 py-2 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold cursor-pointer"
                >
                  Close Inspector
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          POP-UP MODAL 2: EXPORT AUDIT TRAIL MODAL DIALOG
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
                      Export Audit Trail
                    </h3>
                    <span className="text-xs text-[#71594D]">Security Ledger Archive</span>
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
                Download the complete chronological audit stream for external compliance reviews, security audits, or accounting verification.
              </p>

              {/* Format Select */}
              <div className="flex flex-col gap-2 text-xs">
                <label className="font-bold text-[#4C0816]">Choose Export Format:</label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    onClick={() => setExportFormat("json")}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                      exportFormat === "json"
                        ? "border-[#4C0816] bg-[#FFF8F4] ring-2 ring-[#4C0816]/20 font-bold text-[#4C0816]"
                        : "border-gray-200 text-[#71594D]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">data_object</span>
                    <span>JSON Raw Stream</span>
                  </label>

                  <label
                    onClick={() => setExportFormat("csv")}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                      exportFormat === "csv"
                        ? "border-[#4C0816] bg-[#FFF8F4] ring-2 ring-[#4C0816]/20 font-bold text-[#4C0816]"
                        : "border-gray-200 text-[#71594D]"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">table_chart</span>
                    <span>CSV Spreadsheet</span>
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
                  onClick={handleDownloadAuditTrail}
                  className="px-6 py-2 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">file_download</span>
                  <span>Export File</span>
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
