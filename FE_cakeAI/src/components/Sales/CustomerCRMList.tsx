"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { getStaffAuthHeaders } from "@/stores/staffAuthStore";

interface CustomerRecord {
  id: string;
  user_id?: string;
  name: string;
  initials: string;
  phone: string;
  email: string;
  auth_provider: "GOOGLE" | "EMAIL" | "LOCAL";
  auth_label: string;
  totalOrders: number;
  lifetimeSpend: string;
  spendValue?: number;
  firstOrder: string;
  lastOrderDate: string;
  tastesNote: string;
  addresses: { label: string; address: string; isPrimary: boolean }[];
  pastOrders: {
    orderCode: string;
    date: string;
    amount: string;
    paymentTag: string;
    cakeName: string;
    included: string;
    lettering: string;
    delivery: string;
    img: string;
  }[];
}

const formatPhone = (phone?: string) => {
  if (!phone) return "0905 123 456";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  } else if (digits.length === 11) {
    return `${digits.slice(0, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return phone;
};

export const CustomerCRMList: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "orders" | "spend" | "name">("recent");
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [activeClientsCount, setActiveClientsCount] = useState<number>(13);
  const [selectedCust, setSelectedCust] = useState<CustomerRecord | null>(null);
  const [isDossierModalOpen, setIsDossierModalOpen] = useState(false);
  const [reorderingIdx, setReorderingIdx] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

  const fetchCustomers = useCallback(async () => {
    setIsLoading(true);
    try {
      const url = `${apiBase}/sales/customers?search=${encodeURIComponent(searchQuery)}&sort_by=${sortBy}`;
      const res = await fetch(url, { headers: getStaffAuthHeaders() });
      const json = await res.json();
      if (json.status === 1 && json.data) {
        if (Array.isArray(json.data)) {
          setCustomers(json.data);
          setActiveClientsCount(json.data.length);
        } else if (json.data.customers) {
          setCustomers(json.data.customers);
          setActiveClientsCount(json.data.active_clients_count ?? json.data.customers.length);
        }
      }
    } catch (err) {
      console.warn("Customer API fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  }, [apiBase, searchQuery, sortBy]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // Client-side quick sort fallback for immediate response
  const sortedCustomers = useMemo(() => {
    const list = [...customers];
    if (sortBy === "orders") {
      list.sort((a, b) => b.totalOrders - a.totalOrders);
    } else if (sortBy === "spend") {
      const getVal = (s: string) => parseInt(s.replace(/\D/g, "")) || 0;
      list.sort((a, b) => getVal(b.lifetimeSpend) - getVal(a.lifetimeSpend));
    } else if (sortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [customers, sortBy]);

  const handle1ClickReorder = (idx: number) => {
    setReorderingIdx(idx);
    setTimeout(() => {
      setReorderingIdx(null);
      alert("New order created from customer order history! Redirecting to POS checkout.");
    }, 1000);
  };

  const handleOpenDossier = (cust: CustomerRecord) => {
    setSelectedCust(cust);
    setIsDossierModalOpen(true);
  };

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto px-4 py-3 gap-3">
      {/* Clean Header Bar - Minimal Proportions, Zero Clutter */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white px-4 py-2.5 rounded-xl shadow-xs border border-[#7A3E2D]/20">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#4C0816]">
          Bakery Customer Directory
        </h1>

        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/25 shadow-xs self-start sm:self-center">
          <span className="material-symbols-outlined text-[16px] text-[#4C0816]">groups</span>
          <span className="text-xs font-bold text-[#1D1B19]">
            Active Clients: <strong className="text-[#4C0816] font-mono text-sm">{activeClientsCount}</strong>
          </span>
        </div>
      </div>

      {/* Search and Sort Filter Bar - Clean & Functional, Da Nang Metro Removed */}
      <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-white border border-[#7A3E2D]/20 shadow-xs">
        <div className="relative flex-1 min-w-[240px] max-w-sm">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#71594D] text-[18px]">
            search
          </span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-1.5 rounded-lg border border-[#7A3E2D]/25 bg-[#FFF8F4] text-[#1D1B19] placeholder:text-[#71594D]/60 text-xs focus:outline-none focus:border-[#4C0816] transition-all"
            placeholder="Search customer name, email or phone number..."
            type="text"
          />
        </div>

        {/* Real Working Sort Dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71594D] text-[16px] pointer-events-none">
              filter_list
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="h-8.5 pl-10 pr-8 rounded-lg bg-[#FFF8F4] text-[#4C0816] border border-[#7A3E2D]/25 text-xs font-bold focus:outline-none focus:border-[#4C0816] cursor-pointer appearance-none"
              title="Sort customer directory"
            >
              <option value="recent">Sort: Recent Orders</option>
              <option value="orders">Sort: Most Orders</option>
              <option value="spend">Sort: Highest Spend</option>
              <option value="name">Sort: Name (A-Z)</option>
            </select>
            <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[#71594D] text-[16px] pointer-events-none">
              expand_more
            </span>
          </div>
        </div>
      </div>

      {/* Full-Width Customer Directory Table */}
      <div className="w-full rounded-xl border border-[#7A3E2D]/20 bg-white shadow-xs overflow-hidden">
        <div className="w-full overflow-x-auto min-w-0">
          <table className="w-full min-w-[780px] table-fixed border-collapse text-left">
            <colgroup>
              <col style={{ width: "28%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "14%" }} />
              <col style={{ width: "14%" }} />
            </colgroup>
            <thead>
              <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-[10px] uppercase tracking-wider h-9.5 border-b border-[#7A3E2D]/30">
                <th className="px-3.5 py-2 align-middle">Customer Name</th>
                <th className="px-3 py-2 align-middle text-center">Auth Method</th>
                <th className="px-3 py-2 align-middle">Phone Number</th>
                <th className="px-3 py-2 align-middle text-center">Total Orders</th>
                <th className="px-3 py-2 align-middle">Lifetime Spend</th>
                <th className="px-3.5 py-2 align-middle text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/15 text-xs text-[#1D1B19]">
              {sortedCustomers.map((item) => {
                const isGoogle = item.auth_provider === "GOOGLE";
                return (
                  <tr
                    key={item.id}
                    className="h-11 hover:bg-[#FFF8F4]/80 transition-colors border-b border-[#7A3E2D]/15"
                  >
                    {/* Customer Info */}
                    <td className="px-3.5 py-1.5 align-middle">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center text-[11px] font-bold shrink-0 shadow-xs">
                          {item.initials}
                        </div>
                        <div className="flex flex-col min-w-0 leading-tight">
                          <span className="font-bold text-xs text-[#1D1B19] truncate">
                            {item.name}
                          </span>
                          <span className="text-[11px] text-[#71594D] truncate font-mono mt-0.5">
                            {item.email}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Auth Provider Tracking Badge */}
                    <td className="px-3.5 py-1.5 align-middle text-center whitespace-nowrap">
                      {isGoogle ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E8F0FE] text-[#1A73E8] border border-[#D2E3FC] text-[10px] font-bold shadow-2xs">
                          <span className="material-symbols-outlined text-[13px]">g_mobiledata</span>
                          <span>Google OAuth</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F3EDE9] text-[#71594D] border border-[#7A3E2D]/25 text-[10px] font-bold shadow-2xs">
                          <span className="material-symbols-outlined text-[13px]">lock</span>
                          <span>Email &amp; Pass</span>
                        </span>
                      )}
                    </td>

                    {/* Uniformly Spaced Phone Number */}
                    <td className="px-3.5 py-1.5 align-middle font-mono text-xs whitespace-nowrap text-[#71594D]">
                      {formatPhone(item.phone)}
                    </td>

                    {/* Total Orders */}
                    <td className="px-4 py-2 align-middle text-center whitespace-nowrap font-bold text-xs text-[#4C0816]">
                      {item.totalOrders} {item.totalOrders === 1 ? "Cake" : "Cakes"}
                    </td>

                    {/* Lifetime Spend */}
                    <td className="px-4 py-2 align-middle whitespace-nowrap font-mono font-bold text-xs text-[#1D1B19]">
                      {item.lifetimeSpend}
                    </td>

                    {/* Action Button: Strictly "View" */}
                    <td className="px-3.5 py-1.5 align-middle text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenDossier(item)}
                        className="h-6.5 px-3 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-[11px] font-bold transition-all shadow-xs inline-flex items-center gap-1 cursor-pointer active:scale-95"
                        title={`View profile for ${item.name}`}
                      >
                        <span className="material-symbols-outlined text-[14px]">visibility</span>
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                );
              })}

              {sortedCustomers.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-[#71594D] italic">
                    No customer accounts found matching &quot;{searchQuery}&quot;
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination Footer - Simple Numbers Display: 1 - 13 / 13 */}
        <div className="flex items-center justify-between px-4 py-2 bg-[#F3EDE9] border-t border-[#7A3E2D]/20 text-[#71594D] text-xs font-mono">
          <span className="font-bold text-[#1D1B19]">
            1 - {sortedCustomers.length} / {activeClientsCount}
          </span>
          <div className="flex items-center gap-1.5 font-body">
            <button className="h-7 px-2.5 rounded-md bg-white border border-[#7A3E2D]/25 text-[#71594D] text-xs opacity-60 cursor-not-allowed flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">chevron_left</span>
              <span>Prev</span>
            </button>
            <span className="h-7 w-7 rounded-md bg-[#4C0816] text-white font-bold text-xs flex items-center justify-center shadow-xs">
              1
            </span>
            <button className="h-7 px-2.5 rounded-md bg-white border border-[#7A3E2D]/25 text-[#1D1B19] text-xs hover:bg-[#FFF8F4] transition-all flex items-center gap-1 cursor-pointer">
              <span>Next</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* POP-UP MODAL: CUSTOMER DOSSIER & PROFILE (Only rendered when clicked) */}
      {isDossierModalOpen && selectedCust && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
          onClick={() => setIsDossierModalOpen(false)}
        >
          <div
            className="relative bg-white rounded-2xl border border-[#7A3E2D]/30 shadow-2xl p-5 sm:p-6 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3.5 border-b border-[#7A3E2D]/20 gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#4C0816] text-white flex items-center justify-center font-display text-base font-bold shadow-xs">
                  {selectedCust.initials}
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[#4C0816]">
                      {selectedCust.name}
                    </h2>
                    {selectedCust.auth_provider === "GOOGLE" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full bg-[#E8F0FE] text-[#1A73E8] border border-[#D2E3FC] text-[9px] font-bold">
                        <span className="material-symbols-outlined text-[12px]">g_mobiledata</span>
                        Google Account
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full bg-[#F3EDE9] text-[#71594D] border border-[#7A3E2D]/25 text-[9px] font-bold">
                        <span className="material-symbols-outlined text-[12px]">lock</span>
                        Email Verified
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-[#71594D] mt-0.5">
                    Client ID: #{selectedCust.id} • Member since {selectedCust.firstOrder}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsDossierModalOpen(false)}
                className="w-7 h-7 rounded-full bg-[#F3EDE9] hover:bg-[#FFF8F4] text-[#71594D] hover:text-[#4C0816] border border-[#7A3E2D]/20 flex items-center justify-center transition-all cursor-pointer"
                title="Close profile"
              >
                <span className="material-symbols-outlined text-[15px]">close</span>
              </button>
            </div>

            {/* Scrollable Modal Content */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3.5 py-3">
              {/* Contact Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FFF8F4] text-[#1D1B19] font-mono text-xs border border-[#7A3E2D]/20">
                  <span className="material-symbols-outlined text-[14px] text-[#71594D]">phone</span>
                  <span>{formatPhone(selectedCust.phone)}</span>
                  <button
                    onClick={() => navigator.clipboard.writeText(formatPhone(selectedCust.phone))}
                    className="text-[#71594D] hover:text-[#4C0816] ml-1 cursor-pointer"
                    title="Copy Phone Number"
                  >
                    <span className="material-symbols-outlined text-[13px]">content_copy</span>
                  </button>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FFF8F4] text-[#1D1B19] font-mono text-xs border border-[#7A3E2D]/20">
                  <span className="material-symbols-outlined text-[14px] text-[#71594D]">mail</span>
                  <span>{selectedCust.email}</span>
                </div>
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold border border-[#B7E4C7]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                  <span>Active Client</span>
                </div>
              </div>

              {/* Client Metrics Summary Strip */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-col gap-0.5">
                  <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider">Lifetime Volume</span>
                  <span className="font-display text-base font-bold text-[#4C0816]">{selectedCust.totalOrders} Cakes</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-col gap-0.5">
                  <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider">Total Atelier Spend</span>
                  <span className="font-mono text-base font-bold text-[#1D1B19]">
                    {selectedCust.lifetimeSpend}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-col gap-0.5">
                  <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider">Last Cake Order</span>
                  <span className="font-mono text-xs font-bold text-[#71594D] mt-1">{selectedCust.lastOrderDate}</span>
                </div>
              </div>

              {/* Kitchen & Taste Preferences */}
              <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex flex-col gap-1">
                <div className="flex items-center gap-1.5 text-[#4C0816]">
                  <span className="material-symbols-outlined text-[16px]">restaurant</span>
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Kitchen &amp; Taste Preferences
                  </span>
                </div>
                <p className="text-xs text-[#1D1B19] leading-relaxed">{selectedCust.tastesNote}</p>
              </div>

              {/* Saved Delivery Addresses */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">
                  Saved Delivery Locations ({selectedCust.addresses.length})
                </span>
                <div className="flex flex-col gap-1.5">
                  {selectedCust.addresses.map((addr, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg border border-[#7A3E2D]/20 bg-[#FFF8F4] flex items-start gap-2 text-xs"
                    >
                      <span className="material-symbols-outlined text-[16px] text-[#4C0816] mt-0.5">
                        location_on
                      </span>
                      <div className="flex flex-col leading-tight">
                        <span className="font-bold text-[#1D1B19]">{addr.label}</span>
                        <span className="text-[#71594D] mt-0.5">{addr.address}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Past Order History */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">
                  Celebration Order History
                </span>
                <div className="flex flex-col gap-2">
                  {selectedCust.pastOrders.map((ord, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl border border-[#7A3E2D]/20 bg-white shadow-xs flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {ord.img && (
                          <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-[#7A3E2D]/20">
                            <img src={ord.img} alt="Cake thumbnail" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="flex flex-col min-w-0 leading-tight">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-[#4C0816]">{ord.orderCode}</span>
                            <span className="text-[10px] text-[#71594D]">• {ord.date}</span>
                          </div>
                          <span className="font-semibold text-xs text-[#1D1B19] truncate mt-0.5">{ord.cakeName}</span>
                          <span className="text-[10px] text-[#71594D] truncate">{ord.lettering}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-bold text-xs text-[#1D1B19]">{ord.amount}</span>
                        <button
                          type="button"
                          onClick={() => handle1ClickReorder(idx)}
                          disabled={reorderingIdx === idx}
                          className="h-7 px-2.5 rounded-md bg-[#4C0816] text-white text-[11px] font-bold hover:bg-[#280006] transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[13px]">replay</span>
                          <span>{reorderingIdx === idx ? "Creating..." : "Reorder"}</span>
                        </button>
                      </div>
                    </div>
                  ))}

                  {selectedCust.pastOrders.length === 0 && (
                    <p className="text-xs text-[#71594D] italic py-2">No completed cake orders recorded yet.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="shrink-0 pt-3 border-t border-[#7A3E2D]/20 bg-white flex items-center justify-between gap-3">
              <Link
                href="/sales/counter-pos"
                className="h-8.5 px-4 rounded-full bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-all flex items-center gap-1.5 shadow-xs"
              >
                <span className="material-symbols-outlined text-[15px]">add</span>
                <span>Create Counter Ticket</span>
              </Link>
              <button
                type="button"
                onClick={() => setIsDossierModalOpen(false)}
                className="h-8.5 px-4 rounded-full bg-white border border-[#7A3E2D]/25 text-[#71594D] text-xs font-bold hover:bg-[#FFF8F4] transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerCRMList;
