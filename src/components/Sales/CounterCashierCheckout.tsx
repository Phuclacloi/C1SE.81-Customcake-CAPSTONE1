"use client";

import React, { useState } from "react";

export const CounterCashierCheckout: React.FC = () => {
  const [tenderMethod, setTenderMethod] = useState<"cash" | "vietqr">("cash");
  const [cashGiven, setCashGiven] = useState<number>(500000);
  const [cart, setCart] = useState([
    { id: 102, name: "Belgian Chocolate Truffle (20cm)", unitPrice: 320000, qty: 1 },
    { id: 105, name: "Gold Acrylic 'Happy Birthday' Topper", unitPrice: 35000, qty: 1 },
    { id: 106, name: "Pastel Number Candle (#5)", unitPrice: 15000, qty: 1 },
  ]);

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const changeDue = Math.max(0, cashGiven - subtotal);

  const updateQty = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: Math.max(0, item.qty + delta) } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const removeRow = (id: number) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const addQuickItem = (name: string, price: number) => {
    const existing = cart.find((i) => i.name === name);
    if (existing) {
      updateQty(existing.id, 1);
    } else {
      setCart((prev) => [...prev, { id: Date.now(), name, unitPrice: price, qty: 1 }]);
    }
  };

  return (
    <main className="w-full min-h-screen bg-[#FFF8F4] p-8 flex flex-col gap-6">
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: 60% Width (7 Cols) Product Catalog & Quick-Picks */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          {/* Quick-Pick Catalog Header */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 p-5 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#4C0816]">Quick-Pick Counter Menu</h2>
                <p className="text-xs text-[#544243]">Ready-to-go boutique cakes, cupcakes &amp; birthday party accents</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 bg-[#D8F3DC] text-[#2D6A4F] rounded-full border border-[#B7E4C7]">
                  Counter Register Active
                </span>
              </div>
            </div>

            {/* Quick Catalog Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => addQuickItem("Belgian Chocolate Truffle (20cm)", 320000)}
                className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 hover:border-[#4C0816] transition-all text-left flex flex-col justify-between group shadow-xs"
              >
                <div>
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">Cake</span>
                  <p className="font-bold text-xs text-[#1D1B19] group-hover:text-[#4C0816] transition-colors line-clamp-1 mt-0.5">
                    Belgian Choco Truffle
                  </p>
                </div>
                <div className="flex justify-between items-center mt-3 pt-2 border-t border-[#7A3E2D]/10">
                  <span className="font-mono text-xs font-bold text-[#4C0816]">320,000 đ</span>
                  <span className="w-6 h-6 rounded-full bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center text-xs font-bold">
                    +
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => addQuickItem("Red Velvet Royal Slice", 55000)}
                className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 hover:border-[#4C0816] transition-all text-left flex flex-col justify-between group shadow-xs"
              >
                <div>
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">Slice</span>
                  <p className="font-bold text-xs text-[#1D1B19] group-hover:text-[#4C0816] transition-colors line-clamp-1 mt-0.5">
                    Red Velvet Royal Slice
                  </p>
                </div>
                <div className="flex justify-between items-center mt-3 pt-2 border-t border-[#7A3E2D]/10">
                  <span className="font-mono text-xs font-bold text-[#4C0816]">55,000 đ</span>
                  <span className="w-6 h-6 rounded-full bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center text-xs font-bold">
                    +
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => addQuickItem("Gold Acrylic 'Happy Birthday' Topper", 35000)}
                className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 hover:border-[#4C0816] transition-all text-left flex flex-col justify-between group shadow-xs"
              >
                <div>
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">Topper</span>
                  <p className="font-bold text-xs text-[#1D1B19] group-hover:text-[#4C0816] transition-colors line-clamp-1 mt-0.5">
                    Gold Acrylic Topper
                  </p>
                </div>
                <div className="flex justify-between items-center mt-3 pt-2 border-t border-[#7A3E2D]/10">
                  <span className="font-mono text-xs font-bold text-[#4C0816]">35,000 đ</span>
                  <span className="w-6 h-6 rounded-full bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center text-xs font-bold">
                    +
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => addQuickItem("Pastel Number Candle (#5)", 15000)}
                className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 hover:border-[#4C0816] transition-all text-left flex flex-col justify-between group shadow-xs"
              >
                <div>
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">Candle</span>
                  <p className="font-bold text-xs text-[#1D1B19] group-hover:text-[#4C0816] transition-colors line-clamp-1 mt-0.5">
                    Pastel Number Candle
                  </p>
                </div>
                <div className="flex justify-between items-center mt-3 pt-2 border-t border-[#7A3E2D]/10">
                  <span className="font-mono text-xs font-bold text-[#4C0816]">15,000 đ</span>
                  <span className="w-6 h-6 rounded-full bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center text-xs font-bold">
                    +
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => addQuickItem("Luxury Silk Ribbon Bow", 20000)}
                className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 hover:border-[#4C0816] transition-all text-left flex flex-col justify-between group shadow-xs"
              >
                <div>
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">Accent</span>
                  <p className="font-bold text-xs text-[#1D1B19] group-hover:text-[#4C0816] transition-colors line-clamp-1 mt-0.5">
                    Luxury Silk Ribbon
                  </p>
                </div>
                <div className="flex justify-between items-center mt-3 pt-2 border-t border-[#7A3E2D]/10">
                  <span className="font-mono text-xs font-bold text-[#4C0816]">20,000 đ</span>
                  <span className="w-6 h-6 rounded-full bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center text-xs font-bold">
                    +
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => addQuickItem("Fresh Strawberry Cupcake Box (4pcs)", 120000)}
                className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 hover:border-[#4C0816] transition-all text-left flex flex-col justify-between group shadow-xs"
              >
                <div>
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">Pack of 4</span>
                  <p className="font-bold text-xs text-[#1D1B19] group-hover:text-[#4C0816] transition-colors line-clamp-1 mt-0.5">
                    Strawberry Cupcake (4pcs)
                  </p>
                </div>
                <div className="flex justify-between items-center mt-3 pt-2 border-t border-[#7A3E2D]/10">
                  <span className="font-mono text-xs font-bold text-[#4C0816]">120,000 đ</span>
                  <span className="w-6 h-6 rounded-full bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center text-xs font-bold">
                    +
                  </span>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: 40% Width (5 Cols) Cashier Register & Tender Terminal */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          {/* Ticket Line Items Box */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-sm flex flex-col overflow-hidden">
            <div className="p-4 bg-[#F3EDE9] flex items-center justify-between border-b border-[#7A3E2D]/15">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#4C0816] text-[20px]">shopping_basket</span>
                <span className="font-display text-base font-bold text-[#1D1B19]">Current Order Ticket</span>
              </div>
              <span className="bg-[#4C0816] text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
                {cart.length} items
              </span>
            </div>

            {/* List */}
            <div className="max-h-64 overflow-y-auto p-3 flex flex-col gap-2">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-2.5 bg-[#FFF8F4] rounded-xl border border-[#7A3E2D]/10">
                  <div className="flex flex-col min-w-0 pr-2">
                    <span className="font-bold text-xs text-[#1D1B19] truncate">{item.name}</span>
                    <span className="text-[11px] text-secondary font-mono">{item.unitPrice.toLocaleString("vi-VN")} đ / unit</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center bg-[#F3EDE9] rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, -1)}
                        className="w-6 h-6 flex items-center justify-center text-[#1D1B19] font-bold hover:bg-white rounded"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-bold text-xs text-[#1D1B19]">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, 1)}
                        className="w-6 h-6 flex items-center justify-center text-[#1D1B19] font-bold hover:bg-white rounded"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#4C0816] w-20 text-right">
                      {(item.unitPrice * item.qty).toLocaleString("vi-VN")} đ
                    </span>
                    <button
                      type="button"
                      onClick={() => removeRow(item.id)}
                      className="text-secondary hover:text-red-700 p-1"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </div>
              ))}
              {cart.length === 0 && (
                <p className="text-center text-xs text-secondary italic py-8">Ticket is empty</p>
              )}
            </div>

            {/* Totals Breakdown Ledger */}
            <div className="bg-[#F9F2EE] p-4 flex flex-col gap-2 border-t border-[#7A3E2D]/15">
              <div className="flex items-center justify-between text-xs text-[#544243]">
                <span>Item Subtotal:</span>
                <span className="font-mono font-bold">{subtotal.toLocaleString("vi-VN")} VND</span>
              </div>
              <div className="pt-2 border-t border-[#7A3E2D]/10 flex items-baseline justify-between">
                <div>
                  <span className="font-bold text-sm text-[#1D1B19]">Total Amount Due</span>
                  <p className="text-[10px] text-[#544243]">Includes 8% VAT &amp; standard packaging</p>
                </div>
                <span className="font-mono text-2xl font-bold text-[#4C0816]">
                  {subtotal.toLocaleString("vi-VN")} VND
                </span>
              </div>
            </div>
          </div>

          {/* Tender Section: STRICTLY 2 METHODS (Cash OR Dynamic VietQR) - NO CARD EDC */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 p-5 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-secondary font-bold">
                Tender Method (No Card EDC)
              </span>
              <span className="text-xs text-[#2D6A4F] flex items-center gap-1 font-bold">
                <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span> Cash / QR Only
              </span>
            </div>

            {/* Two Toggle Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#F3EDE9] rounded-xl">
              <button
                type="button"
                onClick={() => setTenderMethod("cash")}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  tenderMethod === "cash"
                    ? "bg-[#4C0816] text-white shadow-sm"
                    : "text-secondary hover:text-[#1D1B19]"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">payments</span>
                <span>Cash Tender</span>
              </button>
              <button
                type="button"
                onClick={() => setTenderMethod("vietqr")}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  tenderMethod === "vietqr"
                    ? "bg-[#4C0816] text-white shadow-sm"
                    : "text-secondary hover:text-[#1D1B19]"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">qr_code_2</span>
                <span>Dynamic VietQR</span>
              </button>
            </div>

            {/* PANEL A: Cash Tender Quick Calculator */}
            {tenderMethod === "cash" ? (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCashGiven(500000)}
                    className="h-9 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded-lg text-xs font-bold text-[#1D1B19]"
                  >
                    500,000 đ
                  </button>
                  <button
                    type="button"
                    onClick={() => setCashGiven(subtotal)}
                    className="h-9 bg-[#FDDCCC] text-[#4C0816] rounded-lg text-xs font-bold"
                  >
                    Exact ({Math.round(subtotal / 1000)}k)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCashGiven(cashGiven + 100000)}
                    className="h-9 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded-lg text-xs font-bold text-[#1D1B19]"
                  >
                    + 100,000 đ
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 items-center bg-[#F9F2EE] p-3 rounded-xl border border-[#7A3E2D]/15">
                  <div className="flex flex-col">
                    <label className="text-[11px] text-secondary font-bold mb-1">Cash Given:</label>
                    <input
                      type="number"
                      value={cashGiven}
                      onChange={(e) => setCashGiven(Number(e.target.value))}
                      className="w-full h-9 px-2 bg-white rounded-lg font-mono text-xs font-bold text-[#1D1B19] outline-none"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-[#2D6A4F] font-bold mb-1">Change Due:</span>
                    <div className="h-9 bg-[#D8F3DC] rounded-lg px-2 flex items-center justify-between font-mono font-bold text-xs text-[#2D6A4F]">
                      <span>{changeDue.toLocaleString("vi-VN")} đ</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* PANEL B: Dynamic VietQR Pay View */
              <div className="flex flex-col items-center gap-3 bg-[#FFF8F4] p-4 rounded-xl border border-[#7A3E2D]/20 text-center">
                <span className="bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold px-3 py-0.5 rounded-full">
                  Dynamic VietQR Ready
                </span>
                <p className="font-bold text-sm text-[#1D1B19]">
                  Scan to Pay: <span className="text-[#4C0816] font-mono">{subtotal.toLocaleString("vi-VN")} VND</span>
                </p>
                <div className="w-40 h-40 bg-white p-2 rounded-xl shadow-sm border border-[#7A3E2D]/20 flex items-center justify-center">
                  <img
                    src={`https://api.vietqr.io/image/970422-0774568612-compact2.jpg?amount=${subtotal}&addInfo=POS%20CHECKOUT`}
                    alt="VietQR"
                    className="w-full h-full object-contain"
                  />
                </div>
                <p className="text-[11px] text-secondary font-mono">Account: CUSTOM CAKE AI • MBBank</p>
              </div>
            )}

            {/* Complete Button */}
            <button
              type="button"
              onClick={() => alert(`Sale completed! Receipt printed for ${subtotal.toLocaleString("vi-VN")} VND.`)}
              className="w-full h-12 bg-[#4C0816] text-white font-bold rounded-xl shadow-md hover:bg-[#5C0D1B] transition-all flex items-center justify-center gap-2 text-sm"
            >
              <span className="material-symbols-outlined text-[20px]">point_of_sale</span>
              <span>Finalize &amp; Print Counter Receipt</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};
