"use client";

import React, { useState, useEffect, useCallback } from "react";
import apiClient from "@/utils/apiClient";

export interface SystemAuditLogItem {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  category: string;
  actionTitle: string;
  targetRef: string;
  details: string;
  severity: "INFO" | "SUCCESS" | "WARNING" | "CRITICAL" | string;
  ipAddress: string;
}

export default function AdminAuditView() {
  const [logs, setLogs] = useState<SystemAuditLogItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedLog, setSelectedLog] = useState<SystemAuditLogItem | null>(null);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<"json" | "csv">("json");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchAuditLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.get("/admin/audit");
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setLogs(list);
    } catch (err: any) {
      showToast(err?.message || "Failed to load system audit logs from PostgreSQL.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuditLogs();
    const onRefresh = () => fetchAuditLogs();
    window.addEventListener("focus", onRefresh);
    window.addEventListener("admin-refresh", onRefresh);
    return () => {
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("admin-refresh", onRefresh);
    };
  }, [fetchAuditLogs]);

  const filteredLogs = logs.filter((log) => {
    if (roleFilter !== "ALL" && log.actorRole !== roleFilter) return false;
    if (categoryFilter !== "ALL" && log.category !== categoryFilter) return false;
    if (severityFilter !== "ALL" && log.severity !== severityFilter) return false;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      log.actionTitle.toLowerCase().includes(q) ||
      log.actorName.toLowerCase().includes(q) ||
      log.actorRole.toLowerCase().includes(q) ||
      log.targetRef.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q) ||
      log.category.toLowerCase().includes(q)
    );
  });

  const orderFlowCount = logs.filter((l) => l.category === "ORDER_FLOW").length;
  const paymentCount = logs.filter((l) => l.category === "PAYMENT_SETTLEMENT").length;
  const adminActionCount = logs.filter((l) => l.actorRole === "ADMIN").length;

  const roleBadgeMeta = (role: string) => {
    const r = (role || "").toUpperCase();
    if (r === "ADMIN") {
      return {
        label: "ADMIN",
        bg: "bg-[#4C0816]/10",
        text: "text-[#4C0816]",
      };
    }
    if (r === "SALES") {
      return {
        label: "NV-BH (Sales)",
        bg: "bg-[#92400E]/15",
        text: "text-[#92400E]",
      };
    }
    if (r === "KITCHEN") {
      return {
        label: "NV-BEP (Kitchen)",
        bg: "bg-[#B45309]/15",
        text: "text-[#B45309]",
      };
    }
    if (r === "DECORATOR") {
      return {
        label: "NV-DECOR (Decor)",
        bg: "bg-[#71594D]/15",
        text: "text-[#71594D]",
      };
    }
    if (r === "SEPAY_WEBHOOK") {
      return {
        label: "SePay Webhook",
        bg: "bg-[#D8F3DC]",
        text: "text-[#2D6A4F]",
      };
    }
    if (r === "CUSTOMER") {
      return {
        label: "Customer",
        bg: "bg-blue-50",
        text: "text-blue-700",
      };
    }
    return {
      label: r || "SYSTEM",
      bg: "bg-gray-100",
      text: "text-gray-700",
    };
  };

  const handleCopyPayload = (log: SystemAuditLogItem) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(JSON.stringify(log, null, 2));
      showToast("Copied audit record JSON to clipboard.");
    }
  };

  const handleDownloadAudit = () => {
    if (exportFormat === "json") {
      const content =
        "data:text/json;charset=utf-8," +
        encodeURIComponent(
          JSON.stringify(
            {
              auditTitle: "CustomCakeAI - System Operations Audit Trail",
              exportedAt: new Date().toISOString(),
              recordsCount: filteredLogs.length,
              records: filteredLogs,
            },
            null,
            2
          )
        );
      const a = document.createElement("a");
      a.setAttribute("href", content);
      a.setAttribute("download", "customcakeai_audit_logs.json");
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      const headers = [
        "Timestamp",
        "ActorName",
        "ActorRole",
        "Category",
        "ActionTitle",
        "TargetRef",
        "Severity",
        "Details",
      ];
      const rows = filteredLogs.map((l) =>
        [
          l.timestamp,
          `"${l.actorName.replace(/"/g, '""')}"`,
          l.actorRole,
          l.category,
          `"${l.actionTitle.replace(/"/g, '""')}"`,
          `"${l.targetRef.replace(/"/g, '""')}"`,
          l.severity,
          `"${l.details.replace(/"/g, '""')}"`,
        ].join(",")
      );
      const csvContent =
        "data:text/csv;charset=utf-8," + encodeURIComponent([headers.join(","), ...rows].join("\n"));
      const a = document.createElement("a");
      a.setAttribute("href", csvContent);
      a.setAttribute("download", "customcakeai_audit_logs.csv");
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setShowExportModal(false);
    showToast(`Exported ${filteredLogs.length} audit logs (${exportFormat.toUpperCase()}).`);
  };

  const initials = (name: string) => {
    const parts = (name || "System").trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return (parts[0]?.slice(0, 2) || "SY").toUpperCase();
  };

  return (
    <>
      <div className="w-full flex flex-col gap-5 text-[#1D1B19] animate-fade-in">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#7A3E2D]/20">
          <div>
            <h1 className="font-headline text-xl sm:text-2xl text-[#4C0816] font-bold tracking-tight">
              System Operations Audit Log
            </h1>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={fetchAuditLogs}
              className="h-9 px-3.5 rounded-xl bg-white border border-[#7A3E2D]/30 hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              <span>Refresh Stream</span>
            </button>

            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="h-9 px-4 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px] text-[#FFDEA4]">download</span>
              <span>Export Audit</span>
            </button>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
                Total Recorded Events
              </span>
              <span className="material-symbols-outlined text-[18px] text-[#4C0816]">history</span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#4C0816]">
              {logs.length} Events
            </div>
            <span className="text-[11px] text-[#71594D] mt-1">PostgreSQL audit_logs table</span>
          </div>

          <div className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
                Order &amp; Station Flow
              </span>
              <span className="material-symbols-outlined text-[18px] text-[#B45309]">bakery_dining</span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#B45309]">
              {orderFlowCount} Transitions
            </div>
            <span className="text-[11px] text-[#71594D] mt-1">Customer, Sales, Kitchen, Decor</span>
          </div>

          <div className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
                Payment &amp; SePay Sync
              </span>
              <span className="material-symbols-outlined text-[18px] text-[#2D6A4F]">payments</span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#2D6A4F]">
              {paymentCount} Settlements
            </div>
            <span className="text-[11px] text-[#71594D] mt-1">VietQR SePay &amp; Cash Drawer</span>
          </div>

          <div className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
                Admin Governance
              </span>
              <span className="material-symbols-outlined text-[18px] text-[#4C0816]">shield_person</span>
            </div>
            <div className="mt-2 font-headline text-2xl font-bold text-[#4C0816]">
              {adminActionCount} Actions
            </div>
            <span className="text-[11px] text-[#71594D] mt-1">Pricing, RBAC, Capacity, AI Key</span>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-[#7A3E2D]/40 p-3.5 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 flex-1">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-bold text-[#71594D]">Actor Role:</label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
              >
                <option value="ALL">All 5 Actors &amp; Webhooks</option>
                <option value="ADMIN">ADMIN (Atelier Executive)</option>
                <option value="SALES">SALES (NV-BH)</option>
                <option value="KITCHEN">KITCHEN (NV-BEP)</option>
                <option value="DECORATOR">DECORATOR (NV-DECOR)</option>
                <option value="CUSTOMER">CUSTOMER (Storefront)</option>
                <option value="SEPAY_WEBHOOK">SEPAY_WEBHOOK</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-bold text-[#71594D]">Category:</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
              >
                <option value="ALL">All Categories</option>
                <option value="ORDER_FLOW">ORDER_FLOW</option>
                <option value="PAYMENT_SETTLEMENT">PAYMENT_SETTLEMENT</option>
                <option value="PRICING_MATRIX">PRICING_MATRIX</option>
                <option value="VOUCHER_CAMPAIGN">VOUCHER_CAMPAIGN</option>
                <option value="CAPACITY_OVERRIDE">CAPACITY_OVERRIDE</option>
                <option value="STAFF_RBAC">STAFF_RBAC</option>
                <option value="NOTIFICATION_BROADCAST">NOTIFICATION_BROADCAST</option>
                <option value="AI_GATEWAY">AI_GATEWAY</option>
                <option value="AI_STUDIO">AI_STUDIO</option>
                <option value="CATALOG_CRUD">CATALOG_CRUD</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-bold text-[#71594D]">Severity:</label>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
              >
                <option value="ALL">All Severities</option>
                <option value="SUCCESS">SUCCESS</option>
                <option value="INFO">INFO</option>
                <option value="WARNING">WARNING</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-bold text-[#71594D]">Search:</label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Order, staff, details..."
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl pl-8 pr-3 py-1.5 text-xs font-medium text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
                <span className="material-symbols-outlined text-[15px] text-gray-400 absolute left-2.5 top-2 pointer-events-none">
                  search
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center self-end md:self-center shrink-0">
            <span className="text-xs text-[#71594D] font-mono font-bold bg-[#F3EDE9] px-3 py-1.5 rounded-xl border border-[#7A3E2D]/20">
              {filteredLogs.length} / {logs.length}
            </span>
          </div>
        </section>

        <section className="w-full overflow-x-auto rounded-xl border border-[#7A3E2D]/50 bg-white shadow-2xs">
          <table className="w-full min-w-[920px] table-fixed border-collapse text-left">
            <colgroup>
              <col style={{ width: "16%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "30%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "8%" }} />
            </colgroup>
            <thead>
              <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-[11px] uppercase tracking-wider h-10 border-b border-[#7A3E2D]/30">
                <th className="px-3.5 py-2.5 align-middle">Timestamp (UTC+7)</th>
                <th className="px-3.5 py-2.5 align-middle">Operator &amp; Role</th>
                <th className="px-3.5 py-2.5 align-middle">Action &amp; Summary</th>
                <th className="px-3.5 py-2.5 align-middle">Target Reference</th>
                <th className="px-3.5 py-2.5 align-middle">Severity</th>
                <th className="px-3.5 py-2.5 align-middle text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/15 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#71594D]">
                    Loading system audit logs from PostgreSQL...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#71594D] italic">
                    No activity logs match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const badge = roleBadgeMeta(log.actorRole);
                  return (
                    <tr key={log.id} className="hover:bg-[#FFF8F4]/80 transition-colors">
                      <td className="px-3.5 py-2.5 align-middle whitespace-nowrap">
                        <span className="font-mono text-[11px] font-semibold text-[#544243]">
                          {log.timestamp}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 align-middle">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[11px] shrink-0 ${badge.bg} ${badge.text}`}
                          >
                            {initials(log.actorName)}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-[#1D1B19] truncate">{log.actorName}</span>
                            <span className="text-[10px] text-[#71594D] font-semibold truncate">
                              {badge.label}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 align-middle">
                        <div className="flex flex-col">
                          <span className="font-bold text-[#1D1B19] truncate" title={log.actionTitle}>
                            {log.actionTitle}
                          </span>
                          <span className="text-[11px] text-[#71594D] truncate" title={log.details}>
                            {log.details}
                          </span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 align-middle whitespace-nowrap">
                        <span className="font-mono font-bold text-[11px] text-[#4C0816] bg-[#FFF8F4] px-2 py-0.5 rounded border border-[#7A3E2D]/20">
                          {log.targetRef}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 align-middle whitespace-nowrap">
                        {log.severity === "SUCCESS" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]" />
                            SUCCESS
                          </span>
                        )}
                        {log.severity === "WARNING" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#B45309]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#B45309]" />
                            WARNING
                          </span>
                        )}
                        {log.severity === "CRITICAL" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                            CRITICAL
                          </span>
                        )}
                        {log.severity !== "SUCCESS" &&
                          log.severity !== "WARNING" &&
                          log.severity !== "CRITICAL" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                              {log.severity || "INFO"}
                            </span>
                          )}
                      </td>
                      <td className="px-3.5 py-2.5 align-middle text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="px-2.5 py-1 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] font-bold text-xs transition-colors cursor-pointer"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </section>
      </div>

      {selectedLog && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          <div
            onClick={() => setSelectedLog(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity cursor-pointer"
          />
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col p-5 gap-4 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div>
                  <h3 className="font-headline text-base font-bold text-[#4C0816]">
                    Audit Event Inspector
                  </h3>
                  <span className="text-xs text-[#71594D] font-mono font-bold">
                    {selectedLog.timestamp} • {selectedLog.category}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Action:</span>
                  <span className="font-bold text-[#4C0816]">{selectedLog.actionTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Operator:</span>
                  <span className="font-bold text-[#1D1B19]">
                    {selectedLog.actorName} ({selectedLog.actorRole})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Target Ref:</span>
                  <span className="font-mono font-bold text-[#1D1B19]">{selectedLog.targetRef}</span>
                </div>
                <div className="pt-1.5 border-t border-[#7A3E2D]/10">
                  <span className="text-gray-500 block mb-0.5">Full Event Description:</span>
                  <p className="text-[#1D1B19] font-medium leading-relaxed">{selectedLog.details}</p>
                </div>
              </div>

              <pre className="p-3.5 rounded-xl bg-[#1D1B19] text-[#E8C176] font-mono text-[11px] overflow-x-auto max-h-52 border border-gray-700 leading-relaxed">
                {JSON.stringify(selectedLog, null, 2)}
              </pre>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => handleCopyPayload(selectedLog)}
                  className="px-4 py-2 rounded-xl bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">content_copy</span>
                  <span>Copy JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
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
                  Export Audit Trail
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
                  <span>JSON Stream</span>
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
                  onClick={handleDownloadAudit}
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
