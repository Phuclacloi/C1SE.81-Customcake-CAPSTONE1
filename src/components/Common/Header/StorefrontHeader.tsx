"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import Icon from "@/components/Common/Icon";

export interface StorefrontHeaderProps {
  readonly hideNav?: boolean;
}

export default function StorefrontHeader({ hideNav = false }: StorefrontHeaderProps) {
  const pathname = usePathname();
  const cartItems = useCartStore((s) => s.items);
  const user = useAuthStore((s) => s.user);

  const navLinks = [
    { label: "Home", href: "/home" },
    { label: "Cake Menu", href: "/menu" },
    { label: "Custom Studio", href: "/studio" },
    { label: "Track Order", href: "/track" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full flex flex-col shadow-sm">
      {/* 1. Top Announcement Bar */}
      <div className="bg-[#4C0816] text-[#FFF8F4] text-xs py-2 px-4 text-center font-medium flex items-center justify-between sm:justify-center gap-4">
        <span className="flex items-center gap-1.5">
          <Icon name="local_shipping" className="text-[15px] text-[#C9A45C]" />
          <span>Free same-day delivery for Da Nang central districts on orders over 500k!</span>
        </span>
        <span className="hidden sm:inline opacity-60">|</span>
        <span className="hidden sm:inline flex items-center gap-1 text-[11px]">
          <Icon name="location_on" className="text-[14px] text-[#C9A45C]" />
          <span>439 Phan Châu Trinh, Đà Nẵng</span>
        </span>
        <span className="hidden sm:inline opacity-60">|</span>
        <span className="font-bold flex items-center gap-1">
          <Icon name="call" className="text-[14px] text-[#C9A45C]" />
          <span>0774568612</span>
        </span>
      </div>

      {/* 2. Main Storefront Navbar */}
      <div className="w-full bg-[#FFF8F4]/95 backdrop-blur-md border-b border-[#7A3E2D]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/home" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center font-bold shadow-md group-hover:scale-105 transition-transform">
              <Icon name="cake" className="text-[24px] text-white" />
            </div>
            <div>
              <span className="font-headline text-2xl font-bold text-[#4C0816] tracking-tight block">
                CustomCakeAI
              </span>
              <span className="text-[10px] tracking-widest text-[#71594D] uppercase font-bold block -mt-1">
                Haute Pâtisserie Atelier
              </span>
            </div>
          </Link>

          {/* Navigation Links */}
          {!hideNav && (
            <nav className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => {
                const isActive = pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`text-sm font-semibold transition-colors pb-1 border-b-2 ${
                      isActive
                        ? "text-[#4C0816] border-[#4C0816]"
                        : "text-[#71594D] border-transparent hover:text-[#4C0816]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right Action Icons */}
          <div className="flex items-center gap-4">
            {/* Cart Button */}
            <Link
              href="/cart"
              className="relative p-2 text-[#71594D] hover:text-[#4C0816] transition-colors flex items-center justify-center"
              title="View Cart"
            >
              <Icon name="shopping_bag" className="text-[22px]" />
              {cartItems.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#4C0816] text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow">
                  {cartItems.length}
                </span>
              )}
            </Link>

            {/* User Account / Profile */}
            {user ? (
              <Link
                href="/profile"
                className="flex items-center gap-2 pl-3 border-l border-[#7A3E2D]/20 text-xs font-semibold text-[#4C0816] hover:opacity-80 transition-opacity"
              >
                <div className="w-8 h-8 rounded-full bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-xs border border-[#7A3E2D]/30">
                  {user.name.charAt(0)}
                </div>
                <span className="hidden sm:inline font-medium">{user.name}</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#4C0816] text-[#4C0816] text-xs font-bold hover:bg-[#4C0816] hover:text-white transition-all shadow-sm"
              >
                <Icon name="person" className="text-[16px]" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
