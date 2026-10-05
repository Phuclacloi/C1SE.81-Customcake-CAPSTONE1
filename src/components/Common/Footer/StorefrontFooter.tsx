"use client";

import React from "react";
import Link from "next/link";

export default function StorefrontFooter() {
  return (
    <footer className="w-full bg-[#F3EDE9] border-t border-[#7A3E2D]/20 pt-16 pb-12 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
        {/* Col 1: Brand & Atelier Mission */}
        <div className="space-y-4">
          <div className="font-headline text-2xl font-bold text-[#4C0816]">CustomCakeAI</div>
          <p className="text-xs text-[#71594D] leading-relaxed">
            Bespoke birthday cake personalization powered by generative AI. Handcrafted fresh daily with pure French cream and premium Vietnamese fruits.
          </p>
          <div className="text-xs font-semibold text-[#4C0816]">
            Hotline: 0774568612 (08:00 - 21:00 Daily)
          </div>
        </div>

        {/* Col 2: Customer Atelier Links */}
        <div className="space-y-3">
          <div className="font-bold text-xs text-[#4C0816] uppercase tracking-wider">Atelier Experience</div>
          <ul className="text-xs text-[#71594D] space-y-2 font-medium">
            <li><Link href="/menu" className="hover:text-[#4C0816] transition-colors">Signature Cake Menu</Link></li>
            <li><Link href="/studio" className="hover:text-[#4C0816] transition-colors">2D AI Canvas Studio</Link></li>
            <li><Link href="/track" className="hover:text-[#4C0816] transition-colors">Order Progress Tracking</Link></li>
            <li><Link href="/cart" className="hover:text-[#4C0816] transition-colors">Shopping Cart & VietQR</Link></li>
          </ul>
        </div>

        {/* Col 3: Central Bakery Location */}
        <div className="space-y-3">
          <div className="font-bold text-xs text-[#4C0816] uppercase tracking-wider">Central Bakery Atelier</div>
          <p className="text-xs text-[#71594D] leading-relaxed">
            <strong>Address:</strong><br />
            439 Phan Châu Trinh, P. Bình Thuận, Q. Hải Châu, TP. Đà Nẵng
          </p>
          <div className="text-xs text-[#71594D]">
            Working Hours: 08:00 AM — 21:00 PM Daily
          </div>
          <div className="text-xs text-[#2D6A4F] font-bold flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#2D6A4F] inline-block"></span>
            Chilled Delivery Available (Da Nang)
          </div>
        </div>

        {/* Col 4: Internal Operations Portals */}
        <div className="space-y-3">
          <div className="font-bold text-xs text-[#4C0816] uppercase tracking-wider">Internal Portals</div>
          <ul className="text-xs text-[#71594D] space-y-2 font-medium">
            <li><Link href="/sales/dashboard" className="hover:text-[#4C0816] transition-colors">Sales Staff (NV-BH)</Link></li>
            <li><Link href="/kitchen/board" className="hover:text-[#4C0816] transition-colors">Kitchen Oven Board (NV-BEP)</Link></li>
            <li><Link href="/decorator/board" className="hover:text-[#4C0816] transition-colors">Decorator Station (NV-DECOR)</Link></li>
            <li><Link href="/admin/dashboard" className="hover:text-[#4C0816] transition-colors">Executive Admin Portal (CH)</Link></li>
          </ul>
        </div>
      </div>

      {/* Bottom Copyright */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-[#7A3E2D]/15 text-center text-xs text-[#71594D]">
        © 2026 CustomCakeAI (Nhóm C1SE.81). All rights reserved. Capstone Project CMU-SE 450 & CMU-IS 450.
      </div>
    </footer>
  );
}
