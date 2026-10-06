"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import Icon from "@/components/Common/Icon";

export interface StorefrontHeaderProps {
  readonly hideNav?: boolean;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: "order" | "studio" | "promo";
  link: string;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Bếp hoàn thành nướng bánh",
    message: "Đơn hàng #CC-8921 đã nướng xong và chuyển sang công đoạn Decor tạo hình.",
    time: "5 phút trước",
    read: false,
    type: "order",
    link: "/track",
  },
  {
    id: "notif-2",
    title: "Bản phác thảo 2D AI đã sẵn sàng",
    message: "Ý tưởng bánh dâu tây kem tươi của bạn đã được AI tạo xong. Bấm để tùy biến trên Canvas!",
    time: "25 phút trước",
    read: false,
    type: "studio",
    link: "/studio",
  },
  {
    id: "notif-3",
    title: "Ưu đãi mừng tuần lễ khai trương",
    message: "Tặng voucher 50.000đ khi thanh toán đơn bánh qua VietQR SePay.",
    time: "2 giờ trước",
    read: true,
    type: "promo",
    link: "/menu",
  },
];

export default function StorefrontHeader({ hideNav = false }: StorefrontHeaderProps) {
  const pathname = usePathname();
  const cartItems = useCartStore((s) => s.items);
  const user = useAuthStore((s) => s.user);

  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  const markItemAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  };

  // Close notification popover when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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

          {/* Right Action Icons (Notifications + Cart + User) */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Notification Bell with Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setShowNotifications((prev) => !prev)}
                className="relative p-2 text-[#71594D] hover:text-[#4C0816] transition-colors flex items-center justify-center rounded-full hover:bg-[#EDCDBE]/30 cursor-pointer"
                title="Thông báo"
                aria-label="Xem thông báo"
              >
                <Icon name="notifications" className="text-[22px]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-[#4C0816] text-[#FFF8F4] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  {/* Dropdown Header */}
                  <div className="p-4 bg-[#FFF8F4] border-b border-[#7A3E2D]/15 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon name="notifications" className="text-[#4C0816] text-[18px]" />
                      <span className="font-headline font-bold text-[#4C0816] text-sm">
                        Thông báo Atelier
                      </span>
                      {unreadCount > 0 && (
                        <span className="bg-[#4C0816] text-[#FFF8F4] text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          {unreadCount} mới
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="text-[11px] font-semibold text-[#71594D] hover:text-[#4C0816] underline transition-colors"
                      >
                        Đã đọc tất cả
                      </button>
                    )}
                  </div>

                  {/* Notification List */}
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#7A3E2D]/10">
                    {notifications.length > 0 ? (
                      notifications.map((notif) => (
                        <Link
                          key={notif.id}
                          href={notif.link}
                          onClick={() => {
                            markItemAsRead(notif.id);
                            setShowNotifications(false);
                          }}
                          className={`p-3.5 flex items-start gap-3 hover:bg-[#FFF8F4] transition-colors block ${
                            notif.read ? "opacity-75" : "bg-[#FFF8F4]/50"
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                              notif.type === "order"
                                ? "bg-[#fddccc] text-[#7A3E2D]"
                                : notif.type === "studio"
                                ? "bg-[#EDCDBE] text-[#4C0816]"
                                : "bg-[#ffdea4] text-[#280006]"
                            }`}
                          >
                            <Icon
                              name={
                                notif.type === "order"
                                  ? "cake"
                                  : notif.type === "studio"
                                  ? "auto_awesome"
                                  : "local_offer"
                              }
                              className="text-[16px]"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-xs font-bold text-[#280006] truncate">
                                {notif.title}
                              </h4>
                              {!notif.read && (
                                <span className="w-2 h-2 rounded-full bg-[#4C0816] shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-[#544243] leading-snug mt-0.5 line-clamp-2">
                              {notif.message}
                            </p>
                            <span className="text-[10px] text-[#71594D]/70 mt-1 block">
                              {notif.time}
                            </span>
                          </div>
                        </Link>
                      ))
                    ) : (
                      <div className="p-8 text-center text-xs text-[#71594D]">
                        Không có thông báo mới nào
                      </div>
                    )}
                  </div>

                  {/* Dropdown Footer */}
                  <div className="p-2.5 bg-[#F3EDE9] border-t border-[#7A3E2D]/15 text-center">
                    <Link
                      href="/track"
                      onClick={() => setShowNotifications(false)}
                      className="text-xs font-bold text-[#4C0816] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Tra cứu tiến độ làm bánh</span>
                      <Icon name="arrow_forward" className="text-[14px]" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Cart Button */}
            <Link
              href="/cart"
              className="relative p-2 text-[#71594D] hover:text-[#4C0816] transition-colors flex items-center justify-center rounded-full hover:bg-[#EDCDBE]/30"
              title="Xem giỏ hàng"
            >
              <Icon name="shopping_bag" className="text-[22px]" />
              {cartItems.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#4C0816] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow">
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
