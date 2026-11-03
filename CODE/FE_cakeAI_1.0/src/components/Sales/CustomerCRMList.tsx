"use client";

import React, { useState } from "react";
import Link from "next/link";

interface CustomerRecord {
  id: string;
  name: string;
  initials: string;
  phone: string;
  email: string;
  totalOrders: number;
  lifetimeSpend: string;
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

const mockCustomerDirectory: CustomerRecord[] = [
  {
    id: "CL-DA-4891",
    name: "Thach Hoai Trang",
    initials: "HT",
    phone: "0905 123 456",
    email: "trang@gmail.com",
    totalOrders: 3,
    lifetimeSpend: "1,840,000 ₫",
    firstOrder: "Jun 2026",
    lastOrderDate: "02/10/2026",
    tastesNote:
      "Prefers soft sweetness, chiffon textures, soft pastel pink buttercream, always requests silk ribbon gift box packaging.",
    addresses: [
      {
        label: "Residential Home • Hand delivery preferred",
        address: "123 Tran Phu Street, Hai Chau District, Da Nang",
        isPrimary: true,
      },
      {
        label: "Corporate Office • Reception Drop-off",
        address: "45 Quang Trung Street, Hai Chau District, Da Nang",
        isPrimary: false,
      },
    ],
    pastOrders: [
      {
        orderCode: "#CC-2609-881",
        date: "30/09/2026",
        amount: "858,000 VND",
        paymentTag: "Pre-paid VietQR",
        cakeName: "1 Tier 20cm Pastel Pink Princess Cake",
        included: "Included: Number 5 Artisan Candle Set",
        lettering: "Happy 5th Birthday An",
        delivery: "Home Delivery • 123 Tran Phu",
        img: "https://lh3.googleusercontent.com/aida-public/AB6AXuAFyi6p8HDITbn5RKdz2meAuZDApIl2wAi9rJ4FTCH1aKXh2kw4yypp4cxAjDSzEnaEYtwd1kXy8qcUiqyGp2yWlsi9cqmqjJF3IpFdSRJZRcvMID891jfmpGI6MUycH8uxMRs3bWwU28DYmRwNOVlecBYcXuqoqurKV51iZvRj50Tsp1hZZ6dN3qnVrGBkcTAIQbLpCvRD6Ihjqwn-otXu4VIWbX0ZOrtVYnWY3cWanrrzEzOzmxM",
      },
      {
        orderCode: "#CC-2609-742",
        date: "12/08/2026",
        amount: "320,000 VND",
        paymentTag: "VietQR",
        cakeName: "16cm Belgian Chocolate Truffle Cake",
        included: "Included: Atelier Golden Cake Knife",
        lettering: "Happy Anniversary",
        delivery: "Self Pickup at Atelier",
        img: "https://lh3.googleusercontent.com/aida-public/AB6AXuD_9HlvKV6-0dGew1ww8f7REVcc6y9FnDoxvhhDST92VZuMxbDjJDPTm2vakxbjVb-6xr1dU8swMpRbrZM30mhtF4WbMXoc2eVOpzO2p9F5ws5iwe6AxXxN7wlMznRp9MZsudh1h5ECNNzFrCajXN_k9vBJOmSJJhE2c3WiNmD3BFPG7ZVarTm2sQW2BjeANl7Ir3xSCJxanLoYCsdNMPtW4-p82kye4pOfg6SBRr4Ke84-FVHuHqg",
      },
    ],
  },
  {
    id: "CL-DA-4892",
    name: "Le Minh Anh",
    initials: "MA",
    phone: "0914 882 190",
    email: "minhanh.le@gmail.com",
    totalOrders: 2,
    lifetimeSpend: "840,000 ₫",
    firstOrder: "Jul 2026",
    lastOrderDate: "28/09/2026",
    tastesNote: "Likes fresh strawberry and light vanilla sponge with low sugar chantilly.",
    addresses: [
      {
        label: "Home",
        address: "439 Phan Chau Trinh, Da Nang",
        isPrimary: true,
      },
    ],
    pastOrders: [
      {
        orderCode: "#CC-2609-883",
        date: "28/09/2026",
        amount: "420,000 VND",
        paymentTag: "Cash COD",
        cakeName: "16cm Classic Atelier Chiffon",
        included: "Included: Candle #20",
        lettering: "Happy Birthday Min",
        delivery: "Self Pickup at Atelier",
        img: "https://lh3.googleusercontent.com/aida-public/AB6AXuATS5X9h7Qrd3O8yE9N7uKjIlYyc5AAmfYvKM2UkAM_g_rDvOuuCrFkXjFnwGzgRHJgzN0f9V0kPC-gUPwdKpjt-P7KiQSeeWkd20bT4CsIzfcqNbe4_Cq8lg2OPhkTE0MMznGfgMeoNyjq0NaUWAUeA7QxvCdlGRALyN8zwdACD70qTIaU0xOzL3Dq8DzKSgcwv1lizb3KDGdUIengMgtBzzpCbhldRYBCuN9rE7Zhg810MBJk2a0",
      },
    ],
  },
  {
    id: "CL-DA-4893",
    name: "Tran Dinh Khoa",
    initials: "TK",
    phone: "0935 441 789",
    email: "khoa.tran@outlook.com",
    totalOrders: 4,
    lifetimeSpend: "2,310,000 ₫",
    firstOrder: "May 2026",
    lastOrderDate: "25/09/2026",
    tastesNote: "Frequent celebration orders. Loves Velvet Heart designs with chocolate glaze.",
    addresses: [
      {
        label: "Home",
        address: "45 Nguyen Van Linh, Da Nang",
        isPrimary: true,
      },
    ],
    pastOrders: [
      {
        orderCode: "#CC-2609-885",
        date: "25/09/2026",
        amount: "330,000 VND",
        paymentTag: "Cash COD",
        cakeName: "20cm Velvet Heart Cake",
        included: "Included: Silk ribbon box",
        lettering: "Forever Love",
        delivery: "Home Delivery • 45 Nguyen Van Linh",
        img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBPS_1sCUJNnGuc6H0xhiXjjMoVWVT4BTjyhH6sDM7kCv1BZ211xZst0TWBbQUsvdypHu8fjxcLYduTZer_s4Hsq1KfmGzBMEIfcW3Iu-VdYvmMaPB9v0Tbpyd31pqS1GjF9A0dQJMzHOtCiypE8gi_vTO3dBNsbjUIe_vJEVm8n5TE7GdI7sK3HxAm3svLy9H3bS4ZHjZrA-6GU90la3-Nrf_k87mti6LSPMboPO9cGTHkp7-tpAk",
      },
    ],
  },
  {
    id: "CL-DA-4894",
    name: "Nguyen Thi Mai",
    initials: "TM",
    phone: "0908 991 223",
    email: "mai.nguyen@yahoo.com",
    totalOrders: 1,
    lifetimeSpend: "1,250,000 ₫",
    firstOrder: "Sep 2026",
    lastOrderDate: "20/09/2026",
    tastesNote: "Tiered Blossom celebration cakes with golden calligraphy.",
    addresses: [
      {
        label: "Home",
        address: "88 Bach Dang, Da Nang",
        isPrimary: true,
      },
    ],
    pastOrders: [
      {
        orderCode: "#CC-2609-886",
        date: "20/09/2026",
        amount: "1,250,000 VND",
        paymentTag: "Pre-paid VietQR",
        cakeName: "24cm Tiered Blossom Luxury Cake",
        included: "Included: Deluxe candle set",
        lettering: "Chuc Mung Dai Tho",
        delivery: "Home Delivery • 88 Bach Dang",
        img: "https://lh3.googleusercontent.com/aida-public/AB6AXuAuFHCq-4D_IC6zPF6GXwSI9VtwNu8LLcZPxUKzwhUPsX4g7cITRBGid4krZwERcaA2R61L4Ps4mzi1RbMqE0dke9il37yvKFrZhazp7kx1XTgFNAk1coORkxy6JTk6WN_lq6E1JeVQRlq7fe9JRQIjwqPcs8uDui1ljvfp1jpHvpOwGHZrBx4CKIaLPjojc-AjY507e-lMcjj180f7yOuHuMnyEwZsBvJ1p-RNcWSpbUcEg2eLOcA",
      },
    ],
  },
  {
    id: "CL-DA-4895",
    name: "Pham Duc Hoang",
    initials: "DH",
    phone: "0905 778 221",
    email: "hoang.pd@gmail.com",
    totalOrders: 2,
    lifetimeSpend: "980,000 ₫",
    firstOrder: "Aug 2026",
    lastOrderDate: "15/09/2026",
    tastesNote: "Matcha lovers. Always prefers less sugar and clean buttercream borders.",
    addresses: [
      {
        label: "Office",
        address: "12 Le Duan, Da Nang",
        isPrimary: true,
      },
    ],
    pastOrders: [],
  },
];

export const CustomerCRMList: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCust, setSelectedCust] = useState<CustomerRecord>(mockCustomerDirectory[0]);
  const [reorderingIdx, setReorderingIdx] = useState<number | null>(null);

  const filteredList = mockCustomerDirectory.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.phone.includes(q);
  });

  const handle1ClickReorder = (idx: number) => {
    setReorderingIdx(idx);
    setTimeout(() => {
      setReorderingIdx(null);
      alert("Đã tạo đơn hàng mới từ lịch sử đặt bánh thành công! Chuyển tiếp sang Web Checkout.");
    }, 1200);
  };

  return (
    <div className="flex flex-col w-full px-8 py-6 gap-6">
      {/* Operational Header & Controls */}
      <div className="flex flex-col gap-5 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-container"></span>
            </div>
            <h1 className="font-headline-lg text-primary tracking-tight font-bold">
              Bakery Customer Directory
            </h1>
            <p className="font-body-md text-on-surface-variant max-w-2xl text-sm">
              Search past cake buyers, review taste preferences, and reorder customer celebration favorites.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/60 shadow-sm">
              <span className="material-symbols-outlined text-[18px] text-secondary">groups</span>
              <div className="flex flex-col">
                <span className="font-label-md text-on-surface text-xs font-semibold leading-tight">
                  Active Clients: 348
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Query Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/60">
          <div className="relative flex-1 min-w-[280px] max-w-md">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary text-[20px]">
              search
            </span>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface font-body-md text-xs focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all"
              placeholder="Search customer name or 10-digit phone number..."
              type="text"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-secondary border border-outline-variant/50 text-xs font-label-md">
              <span className="material-symbols-outlined text-[16px]">filter_list</span>
              <span>Sort: Recent Orders</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-secondary border border-outline-variant/50 text-xs font-label-md">
              <span className="material-symbols-outlined text-[16px]">pin_drop</span>
              <span>Da Nang Metro</span>
            </div>
          </div>
        </div>
      </div>

      {/* Split View Workbench: 55% Directory Table / 45% Customer Dossier */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Customer Directory Table (7 cols) */}
        <div className="xl:col-span-7 flex flex-col gap-4">
          <div className="w-full overflow-x-auto min-w-0 rounded-2xl border border-outline-variant/80 bg-surface-container-lowest shadow-sm">
            <table className="w-full min-w-[750px] table-fixed border-collapse text-left">
              <colgroup>
                <col style={{ width: "28%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "18%" }} />
                <col style={{ width: "18%" }} />
                <col style={{ width: "14%" }} />
              </colgroup>
              <thead>
                <tr className="bg-surface-container text-secondary font-label-md text-xs uppercase tracking-wider h-12 border-b border-outline-variant/60">
                  <th className="px-4 py-3.5 align-middle" scope="col">Customer Name</th>
                  <th className="px-4 py-3.5 align-middle" scope="col">Phone Number</th>
                  <th className="px-4 py-3.5 align-middle" scope="col">Total Orders</th>
                  <th className="px-4 py-3.5 align-middle" scope="col">Last Order</th>
                  <th className="px-4 py-3.5 align-middle text-right" scope="col">Actions</th>
                </tr>
              </thead>
              <tbody className="font-body-md text-sm divide-y divide-outline-variant/40">
                {filteredList.map((item) => {
                  const isSelected = selectedCust.id === item.id;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedCust(item)}
                      className={`h-16 transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#FFF8F4] border-l-4 border-l-primary-container"
                          : "hover:bg-surface-container-low"
                      }`}
                    >
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-title-md text-xs font-bold ring-1 ring-tertiary-fixed-dim">
                            {item.initials}
                          </div>
                          <span className="truncate block max-w-full font-title-md text-sm text-primary font-bold">
                            {item.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-middle font-mono text-sm whitespace-nowrap text-secondary">
                        {item.phone}
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap font-price-numeric text-primary-container font-bold">
                        {item.totalOrders} Cakes
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap font-mono text-xs text-secondary">
                        {item.lastOrderDate}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 bg-primary-container text-on-primary px-3 py-1.5 rounded-full font-label-md text-xs font-bold shadow-sm">
                            <span className="material-symbols-outlined text-[14px]">check</span>
                            Selected
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="border border-outline-variant hover:border-secondary text-secondary hover:bg-surface-container px-3 py-1.5 rounded-full font-label-md text-xs font-semibold transition-colors"
                          >
                            View Dossier
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {/* Table Footer / Pagination */}
            <div className="flex items-center justify-between px-6 py-4 bg-surface-container border-t border-outline-variant/60">
              <span className="font-label-md text-secondary text-xs">
                Showing <strong className="text-on-surface">1 to {filteredList.length}</strong> of 348 registered clients
              </span>
              <div className="flex items-center gap-1.5">
                <button className="w-8 h-8 rounded-lg flex items-center justify-center border border-outline-variant/80 text-secondary bg-surface-container-lowest hover:bg-surface">
                  <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                </button>
                <button className="w-8 h-8 rounded-lg flex items-center justify-center bg-primary-container text-on-primary font-label-md text-xs font-bold">
                  1
                </button>
                <button className="w-8 h-8 rounded-lg flex items-center justify-center border border-outline-variant/80 text-secondary bg-surface-container-lowest hover:bg-surface font-label-md text-xs">
                  2
                </button>
                <button className="w-8 h-8 rounded-lg flex items-center justify-center border border-outline-variant/80 text-secondary bg-surface-container-lowest hover:bg-surface font-label-md text-xs">
                  3
                </button>
                <span className="text-secondary px-1 text-xs">...</span>
                <button className="w-8 h-8 rounded-lg flex items-center justify-center border border-outline-variant/80 text-secondary bg-surface-container-lowest hover:bg-surface font-label-md text-xs">
                  70
                </button>
                <button className="w-8 h-8 rounded-lg flex items-center justify-center border border-outline-variant/80 text-secondary bg-surface-container-lowest hover:bg-surface">
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Customer Dossier (5 cols) */}
        <div className="xl:col-span-5 flex flex-col gap-5 bg-surface-container-lowest rounded-2xl border border-outline-variant/80 shadow-md p-6">
          {/* Dossier Header */}
          <div className="flex flex-col gap-4 pb-4 border-b border-outline-variant/40">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-headline-sm text-lg font-bold ring-2 ring-tertiary-fixed-dim shadow-sm">
                  {selectedCust.initials}
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <h2 className="font-headline-md text-primary text-xl font-bold">{selectedCust.name}</h2>
                    <span
                      className="material-symbols-outlined text-[18px] text-tertiary-fixed-dim"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      verified
                    </span>
                  </div>
                  <span className="font-label-md text-secondary text-xs">Client ID: #{selectedCust.id}</span>
                </div>
              </div>
              <Link
                href="/sales/counter-pos"
                className="inline-flex items-center gap-1.5 bg-primary-container hover:bg-[#58111A] text-on-primary px-3.5 py-2 rounded-full font-label-md text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>New Order</span>
              </Link>
            </div>

            {/* Contact Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-on-surface font-mono text-xs border border-outline-variant/40">
                <span className="material-symbols-outlined text-[14px] text-secondary">phone</span>
                <span>{selectedCust.phone}</span>
                <button
                  onClick={() => navigator.clipboard.writeText(selectedCust.phone)}
                  className="text-secondary hover:text-primary ml-1"
                  title="Copy Number"
                >
                  <span className="material-symbols-outlined text-[13px]">content_copy</span>
                </button>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-on-surface font-label-md text-xs border border-outline-variant/40">
                <span className="material-symbols-outlined text-[14px] text-secondary">mail</span>
                <span>{selectedCust.email}</span>
              </div>
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold border border-[#B7E4C7]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                <span>Active Record</span>
              </div>
            </div>
          </div>

          {/* Client Metrics Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-surface-container border border-outline-variant/50 flex flex-col gap-0.5">
              <span className="font-label-md text-[11px] text-secondary uppercase tracking-wider">Lifetime Volume</span>
              <span className="font-title-md text-primary text-base font-bold">{selectedCust.totalOrders} Cakes</span>
            </div>
            <div className="p-3 rounded-xl bg-surface-container border border-outline-variant/50 flex flex-col gap-0.5">
              <span className="font-label-md text-[11px] text-secondary uppercase tracking-wider">Total Atelier Spend</span>
              <span className="font-price-numeric text-primary-container text-base font-bold">
                {selectedCust.lifetimeSpend}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-surface-container border border-outline-variant/50 flex flex-col gap-0.5">
              <span className="font-label-md text-[11px] text-secondary uppercase tracking-wider">First Order</span>
              <span className="font-title-md text-secondary text-base font-bold">{selectedCust.firstOrder}</span>
            </div>
          </div>

          {/* Kitchen & Taste Preferences */}
          <div className="p-4 rounded-xl bg-surface border border-[#FDDCCC] flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-primary-container">
              <span className="material-symbols-outlined text-[18px]">restaurant</span>
              <span className="font-label-md text-xs font-bold uppercase tracking-wider">
                Kitchen &amp; Taste Preferences (Staff Note)
              </span>
            </div>
            <p className="font-body-md text-xs text-on-surface leading-relaxed">{selectedCust.tastesNote}</p>
          </div>

          {/* Saved Delivery Addresses */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-secondary text-xs uppercase tracking-wider font-bold">
                Saved Delivery Locations
              </span>
              <span className="font-label-md text-[11px] text-secondary">{selectedCust.addresses.length} Addresses</span>
            </div>
            <div className="flex flex-col gap-2">
              {selectedCust.addresses.map((addr, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                    addr.isPrimary
                      ? "bg-surface-container-low border-outline-variant/60"
                      : "bg-surface-container-lowest border-outline-variant/40"
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[18px] mt-0.5 ${
                      addr.isPrimary ? "text-primary-container" : "text-secondary"
                    }`}
                  >
                    {addr.isPrimary ? "home" : "apartment"}
                  </span>
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-title-md text-xs font-bold text-on-surface truncate">{addr.address}</span>
                      {addr.isPrimary && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F] border border-[#B7E4C7] whitespace-nowrap">
                          Primary
                        </span>
                      )}
                    </div>
                    <span className="font-body-md text-[11px] text-secondary mt-0.5">{addr.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Past Purchase History */}
          <div className="flex flex-col gap-3 pt-2">
            <div className="flex items-center justify-between pb-1 border-b border-outline-variant/40">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-primary-container">history</span>
                <span className="font-title-md text-sm text-primary font-bold">Order History</span>
              </div>
              <span className="font-label-md text-secondary text-xs">Chronological Ledger</span>
            </div>
            <div className="flex flex-col gap-3">
              {selectedCust.pastOrders.map((ord, idx) => (
                <div
                  key={ord.orderCode}
                  className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/70 shadow-sm flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-outline-variant/30">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-primary-container">{ord.orderCode}</span>
                        <span className="text-outline-variant">•</span>
                        <span className="font-mono text-xs text-secondary">{ord.date}</span>
                      </div>
                      <span className="font-price-numeric text-sm font-bold text-on-surface mt-0.5">{ord.amount}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#D8F3DC] text-[#2D6A4F] border border-[#B7E4C7] whitespace-nowrap">
                      {ord.paymentTag}
                    </span>
                  </div>
                  <div className="flex gap-3">
                    <img
                      className="w-16 h-16 rounded-lg object-cover border border-outline-variant/40 flex-shrink-0"
                      alt={ord.cakeName}
                      src={ord.img}
                    />
                    <div className="flex flex-col min-w-0 flex-1 justify-center">
                      <span className="font-title-md text-xs font-bold text-primary truncate">{ord.cakeName}</span>
                      <span className="font-body-md text-[11px] text-secondary mt-0.5">{ord.included}</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="material-symbols-outlined text-[14px] text-tertiary-fixed-dim">edit_note</span>
                        <span className="font-body-md text-[11px] text-on-surface italic truncate">
                          &ldquo;{ord.lettering}&rdquo;
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-outline-variant/30 text-xs">
                    <div className="flex items-center gap-1 text-secondary text-[11px]">
                      <span className="material-symbols-outlined text-[14px]">local_shipping</span>
                      <span>{ord.delivery}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handle1ClickReorder(idx)}
                      className="inline-flex items-center gap-1 border border-primary-container text-primary-container hover:bg-surface-container px-3 py-1 rounded-full font-label-md text-xs font-bold transition-colors"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {reorderingIdx === idx ? "check" : "replay"}
                      </span>
                      <span>{reorderingIdx === idx ? "Adding to Cart..." : "1-Click Reorder This Cake"}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
