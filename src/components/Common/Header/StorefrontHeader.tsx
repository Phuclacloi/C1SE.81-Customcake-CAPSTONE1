"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore, MOCK_MEMBER_USER } from "@/stores/authStore";
import { useNotificationStore } from "@/stores/notificationStore";
import Icon from "@/components/Common/Icon";

export interface StorefrontHeaderProps {
  readonly hideNav?: boolean;
}

interface CakeMenuItem {
  label: string;
  href: string;
  icon: string;
  description: string;
}

const CAKE_MENU_ITEMS: CakeMenuItem[] = [
  {
    label: "View All",
    href: "/menu",
    icon: "grid_view",
    description: "Browse complete artisan catalog",
  },
  {
    label: "Birthday Cakes",
    href: "/menu?category=birthday",
    icon: "cake",
    description: "Fresh cream, salted egg, mousse & kids",
  },
  {
    label: "Wedding Cakes",
    href: "/menu?category=wedding",
    icon: "celebration",
    description: "1-tier, 2-tier & 3-tier grand banquets",
  },
  {
    label: "Anniversary Cakes",
    href: "/menu?category=anniversary",
    icon: "favorite",
    description: "Vintage piped buttercream roses & ribbons",
  },
  {
    label: "Artisan Snacks",
    href: "/menu?category=snacks",
    icon: "cookie",
    description: "Macarons, sables & handcrafted cookies",
  },
];

export default function StorefrontHeader({ hideNav = false }: StorefrontHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const cartItems = useCartStore((s) => s.items);
  const { user, loginAsMember, continueAsGuest, logout, checkAndSyncSession } = useAuthStore();

  const storeNotifications = useNotificationStore((s) => s.notifications);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const [lastViewedAt, setLastViewedAt] = useState<number>(0);

  useEffect(() => {
    // Non-blocking background session verification and profile sync on mount
    checkAndSyncSession();
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("customcakeai_last_notif_view");
      if (saved) {
        setLastViewedAt(parseInt(saved, 10));
      }
    } catch {
      // fallback
    }
  }, []);

  const unreadCount = storeNotifications.filter(
    (n) => new Date(n.createdAt).getTime() > lastViewedAt
  ).length;

  const handleOpenNotifications = () => {
    setShowNotifications((prev) => {
      const next = !prev;
      if (next) {
        const now = Date.now();
        setLastViewedAt(now);
        try {
          localStorage.setItem("customcakeai_last_notif_view", now.toString());
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const markAllAsRead = () => {
    const now = Date.now();
    setLastViewedAt(now);
    try {
      localStorage.setItem("customcakeai_last_notif_view", now.toString());
    } catch {
      // ignore
    }
  };

  const getRelativeTime = (isoString: string) => {
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    } catch {
      return "Recently";
    }
  };

  // User Account dropdown state
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Cake menu hover dropdown state & timeout
  const [isCakeMenuOpen, setIsCakeMenuOpen] = useState(false);
  const menuTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMenuMouseEnter = () => {
    if (menuTimeoutRef.current) clearTimeout(menuTimeoutRef.current);
    setIsCakeMenuOpen(true);
  };

  const handleMenuMouseLeave = () => {
    menuTimeoutRef.current = setTimeout(() => {
      setIsCakeMenuOpen(false);
    }, 180);
  };

  // Track Order hover dropdown state & timeout
  const [isTrackMenuOpen, setIsTrackMenuOpen] = useState(false);
  const trackMenuTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [quickTrackCode, setQuickTrackCode] = useState("");
  const [quickTrackPhone, setQuickTrackPhone] = useState("");

  const handleTrackMouseEnter = () => {
    if (trackMenuTimeoutRef.current) clearTimeout(trackMenuTimeoutRef.current);
    setIsTrackMenuOpen(true);
  };

  const handleTrackMouseLeave = () => {
    trackMenuTimeoutRef.current = setTimeout(() => {
      setIsTrackMenuOpen(false);
    }, 180);
  };

  // Close menus when navigating
  useEffect(() => {
    setIsCakeMenuOpen(false);
    setIsUserMenuOpen(false);
    setIsTrackMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (menuTimeoutRef.current) clearTimeout(menuTimeoutRef.current);
      if (trackMenuTimeoutRef.current) clearTimeout(trackMenuTimeoutRef.current);
    };
  }, []);

  // Close notification popover & user menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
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
      {/* 1. Top Announcement Bar - Harmonized Warm Cream & Ivory */}
      <div className="bg-[#F7F2EB] text-[#544243] text-xs py-2 px-4 text-center font-medium flex items-center justify-between sm:justify-center gap-4 border-b border-[#7A3E2D]/15">
        <span className="flex items-center gap-1.5">
          <Icon name="calendar_month" className="text-[15px] text-[#92400E]" />
          <span className="font-semibold text-[#280006]">Same-day orders &amp; up to 1-month advance bookings</span>
        </span>
        <span className="hidden sm:inline text-[#7A3E2D]/30 select-none">|</span>
        <span className="hidden md:flex items-center gap-1.5">
          <Icon name="local_shipping" className="text-[15px] text-[#2D6A4F]" />
          <span>Metro courier within 10 km <strong className="text-[#2D6A4F] font-bold">(Free &ge; 500k)</strong></span>
        </span>
        <span className="hidden sm:inline text-[#7A3E2D]/30 select-none">|</span>
        <span className="hidden lg:flex items-center gap-1 text-[11px] text-[#71594D]">
          <Icon name="location_on" className="text-[14px] text-[#92400E]" />
          <span>439 Phan Chau Trinh, Da Nang</span>
        </span>
        <span className="hidden sm:inline text-[#7A3E2D]/30 select-none">|</span>
        <a
          href="tel:0774568612"
          className="font-bold text-[#4C0816] hover:text-[#280006] flex items-center gap-1 transition-colors cursor-pointer"
        >
          <Icon name="call" className="text-[14px] text-[#92400E]" />
          <span className="font-mono">0774568612</span>
        </a>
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
            <nav className="hidden md:flex items-center gap-7">
              {navLinks.map((link) => {
                const isActive = pathname.startsWith(link.href);

                if (link.label === "Cake Menu") {
                  return (
                    <div
                      key={link.href}
                      className="relative group/menu py-2"
                      onMouseEnter={handleMenuMouseEnter}
                      onMouseLeave={handleMenuMouseLeave}
                    >
                      <Link
                        href={link.href}
                        className={`inline-flex items-center gap-1 text-sm font-semibold transition-colors pb-1 border-b-2 cursor-pointer ${
                          isActive
                            ? "text-[#4C0816] border-[#4C0816]"
                            : "text-[#71594D] border-transparent hover:text-[#4C0816] group-hover/menu:text-[#4C0816]"
                        }`}
                      >
                        <span>Cake Menu</span>
                        <Icon
                          name="expand_more"
                          className={`text-[18px] transition-transform duration-200 ${
                            isCakeMenuOpen ? "rotate-180 text-[#4C0816]" : "group-hover/menu:rotate-180"
                          }`}
                        />
                      </Link>

                      {/* Dropdown Menu (Scrollable menu on hover) */}
                      <div
                        className={`absolute top-full left-1/2 -translate-x-1/2 pt-2 w-80 sm:w-96 transition-all duration-200 z-50 ${
                          isCakeMenuOpen
                            ? "visible opacity-100 translate-y-0 pointer-events-auto"
                            : "invisible opacity-0 translate-y-2 pointer-events-none group-hover/menu:visible group-hover/menu:opacity-100 group-hover/menu:translate-y-0 group-hover/menu:pointer-events-auto"
                        }`}
                      >
                        <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-[0_12px_40px_rgba(76,8,22,0.18)] overflow-hidden">
                          {/* Dropdown Header */}
                          <div className="px-4 py-2.5 bg-[#FFF8F4] border-b border-[#7A3E2D]/15 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Icon name="cake" className="text-[#4C0816] text-[16px]" />
                              <span className="font-headline font-bold text-[#4C0816] text-xs uppercase tracking-wider">
                                Artisan Bakery Categories
                              </span>
                            </div>
                            <span className="text-[10px] text-[#71594D] font-medium bg-[#F3EDE9] px-2 py-0.5 rounded-full border border-[#7A3E2D]/10">
                              Scroll for all
                            </span>
                          </div>

                          {/* Scrollable notifications list */}
                          <div className="max-h-[250px] overflow-y-auto overscroll-contain divide-y divide-[#7A3E2D]/10 scroll-smooth pr-0.5 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-[#F3EDE9] [&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/35 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#4C0816]">
                            {CAKE_MENU_ITEMS.map((item) => (
                              <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setIsCakeMenuOpen(false)}
                                className="group/item flex items-center gap-3 p-3.5 hover:bg-[#FFF8F4] transition-all cursor-pointer"
                              >
                                <div className="w-9 h-9 rounded-xl bg-[#F3EDE9] text-[#4C0816] group-hover/item:bg-[#4C0816] group-hover/item:text-[#FFF8F4] flex items-center justify-center shrink-0 transition-all shadow-sm">
                                  <Icon name={item.icon} className="text-[18px]" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs font-bold text-[#280006] group-hover/item:text-[#4C0816] transition-colors block">
                                    {item.label}
                                  </span>
                                  <p className="text-[11px] text-[#544243] truncate mt-0.5">
                                    {item.description}
                                  </p>
                                </div>
                                <Icon
                                  name="chevron_right"
                                  className="text-[16px] text-[#71594D]/40 group-hover/item:text-[#4C0816] group-hover/item:translate-x-0.5 transition-all"
                                />
                              </Link>
                            ))}
                          </div>

                          {/* Dropdown Footer Link */}
                          <div className="p-2.5 bg-[#F3EDE9] border-t border-[#7A3E2D]/15 text-center">
                            <Link
                              href="/studio"
                              onClick={() => setIsCakeMenuOpen(false)}
                              className="text-xs font-bold text-[#4C0816] hover:underline inline-flex items-center gap-1.5"
                            >
                              <Icon name="auto_awesome" className="text-[14px] text-[#C9A45C]" />
                              <span>Design custom cake in 2D Studio</span>
                              <Icon name="arrow_forward" className="text-[13px]" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                if (link.label === "Track Order") {
                  return (
                    <div
                      key={link.href}
                      className="relative group/track py-2"
                      onMouseEnter={handleTrackMouseEnter}
                      onMouseLeave={handleTrackMouseLeave}
                    >
                      <Link
                        href={link.href}
                        className={`inline-flex items-center gap-1 text-sm font-semibold transition-colors pb-1 border-b-2 cursor-pointer ${
                          isActive
                            ? "text-[#4C0816] border-[#4C0816]"
                            : "text-[#71594D] border-transparent hover:text-[#4C0816] group-hover/track:text-[#4C0816]"
                        }`}
                      >
                        <span>Track Order</span>
                        <Icon
                          name="expand_more"
                          className={`text-[18px] transition-transform duration-200 ${
                            isTrackMenuOpen ? "rotate-180 text-[#4C0816]" : "group-hover/track:rotate-180"
                          }`}
                        />
                      </Link>

                      {/* Dropdown Menu when Hovering on Track Order */}
                      <div
                        className={`absolute top-full left-1/2 -translate-x-1/2 pt-2 w-80 sm:w-96 transition-all duration-200 z-50 ${
                          isTrackMenuOpen
                            ? "visible opacity-100 translate-y-0 pointer-events-auto"
                            : "invisible opacity-0 translate-y-2 pointer-events-none group-hover/track:visible group-hover/track:opacity-100 group-hover/track:translate-y-0 group-hover/track:pointer-events-auto"
                        }`}
                      >
                        <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-[0_12px_40px_rgba(76,8,22,0.18)] overflow-hidden">
                          {/* Dropdown Header */}
                          <div className="px-4 py-2.5 bg-[#FFF8F4] border-b border-[#7A3E2D]/15 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Icon name="search" className="text-[#4C0816] text-[16px]" />
                              <span className="font-headline font-bold text-[#4C0816] text-xs uppercase tracking-wider">
                                Quick Order Tracker
                              </span>
                            </div>
                            <span className="text-[10px] text-[#2D6A4F] font-bold bg-[#D8F3DC] px-2 py-0.5 rounded-full border border-[#2D6A4F]/20">
                              Live Status
                            </span>
                          </div>

                          {/* Quick Lookup Form */}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const code = quickTrackCode.trim();
                              const phone = quickTrackPhone.trim();
                              if (code) {
                                setIsTrackMenuOpen(false);
                                router.push(`/track?code=${encodeURIComponent(code)}${phone ? `&phone=${encodeURIComponent(phone)}` : ""}`);
                              }
                            }}
                            className="p-4 space-y-3 bg-white"
                          >
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
                                Order Reference Code *
                              </label>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-[#71594D]">
                                  <Icon name="receipt" className="text-[16px]" />
                                </span>
                                <input
                                  type="text"
                                  required
                                  value={quickTrackCode}
                                  onChange={(e) => setQuickTrackCode(e.target.value.toUpperCase())}
                                  placeholder="#CC-2609-881"
                                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#7A3E2D]/30 text-xs font-bold text-[#4C0816] placeholder-[#71594D]/50 focus:outline-none focus:border-[#4C0816] uppercase"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
                                Phone Number *
                              </label>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-[#71594D]">
                                  <Icon name="call" className="text-[16px]" />
                                </span>
                                <input
                                  type="tel"
                                  required
                                  value={quickTrackPhone}
                                  onChange={(e) => setQuickTrackPhone(e.target.value)}
                                  placeholder="e.g. 0774568612"
                                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#7A3E2D]/30 text-xs text-[#1D1B19] placeholder-[#71594D]/50 focus:outline-none focus:border-[#4C0816]"
                                />
                              </div>
                            </div>

                            <button
                              type="submit"
                              className="w-full h-9 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <span>Track Order Progress</span>
                              <Icon name="arrow_forward" className="text-[14px]" />
                            </button>
                          </form>

                          {/* Quick shortcuts */}
                          <div className="px-4 py-2 bg-[#FFF8F4] border-t border-[#7A3E2D]/10 flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-bold text-[#71594D]">Quick Demo:</span>
                            <button
                              type="button"
                              onClick={() => {
                                setIsTrackMenuOpen(false);
                                router.push("/track?code=CC-2609-881&phone=0774568612");
                              }}
                              className="px-2 py-0.5 rounded-full bg-white hover:bg-[#F3EDE9] border border-[#7A3E2D]/20 text-[10px] font-semibold text-[#4C0816] cursor-pointer"
                            >
                              🎂 #CC-2609-881 (Baking)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsTrackMenuOpen(false);
                                router.push("/track?code=ORD-2026-7734&phone=0774568612");
                              }}
                              className="px-2 py-0.5 rounded-full bg-white hover:bg-[#F3EDE9] border border-[#7A3E2D]/20 text-[10px] font-semibold text-[#2D6A4F] cursor-pointer"
                            >
                              🧁 #ORD-2026-7734 (Delivered)
                            </button>
                          </div>

                          {/* Dropdown Footer Link */}
                          <div className="p-2 bg-[#F3EDE9] border-t border-[#7A3E2D]/15 text-center">
                            <Link
                              href="/track"
                              onClick={() => setIsTrackMenuOpen(false)}
                              className="text-xs font-bold text-[#4C0816] hover:underline inline-flex items-center gap-1.5"
                            >
                              <Icon name="travel_explore" className="text-[14px] text-[#C9A45C]" />
                              <span>Open Full Haute Pâtisserie Tracking Concierge</span>
                              <Icon name="arrow_forward" className="text-[12px]" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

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
                onClick={handleOpenNotifications}
                className="relative p-2 text-[#71594D] hover:text-[#4C0816] transition-colors flex items-center justify-center rounded-full hover:bg-[#EDCDBE]/30 cursor-pointer"
                title="Notifications"
                aria-label="View notifications"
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
                        Atelier Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span className="bg-[#4C0816] text-[#FFF8F4] text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="text-[11px] font-semibold text-[#71594D] hover:text-[#4C0816] underline transition-colors"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  {/* Notification List */}
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#7A3E2D]/10">
                    {storeNotifications.length > 0 ? (
                      storeNotifications.map((notif) => {
                        const isUnread = new Date(notif.createdAt).getTime() > lastViewedAt;
                        const isOrder = notif.type === "ORDER_STATUS";
                        const isNewCake = notif.type === "NEW_CAKE";
                        const isEvent = notif.type === "EVENT";

                        let iconName = "local_offer";
                        let iconBg = "bg-[#ffdea4] text-[#280006]";
                        if (isOrder) {
                          iconName = "cake";
                          iconBg = "bg-[#fddccc] text-[#7A3E2D]";
                        } else if (isNewCake) {
                          iconName = "auto_awesome";
                          iconBg = "bg-[#EDCDBE] text-[#4C0816]";
                        } else if (isEvent) {
                          iconName = "celebration";
                          iconBg = "bg-[#D1FAE5] text-[#065F46]";
                        }

                        return (
                          <Link
                            key={notif.id}
                            href={notif.linkUrl || "/menu"}
                            onClick={() => setShowNotifications(false)}
                            className={`p-3.5 flex items-start gap-3 hover:bg-[#FFF8F4] transition-colors block ${
                              isUnread ? "bg-[#FFF8F4]/80" : "opacity-80"
                            }`}
                          >
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${iconBg}`}
                            >
                              <Icon name={iconName} className="text-[16px]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="text-xs font-bold text-[#280006] truncate">
                                  {notif.title}
                                </h4>
                                {isUnread && (
                                  <span className="w-2 h-2 rounded-full bg-[#4C0816] shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] text-[#544243] leading-snug mt-0.5 line-clamp-2">
                                {notif.message}
                              </p>
                              <span className="text-[10px] text-[#71594D]/70 mt-1 block font-mono">
                                {getRelativeTime(notif.createdAt)}
                              </span>
                            </div>
                          </Link>
                        );
                      })
                    ) : (
                      <div className="p-8 text-center text-xs text-[#71594D]">
                        No new notifications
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
                      <span>Track Live Baking Progress</span>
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
              title="View Cart"
            >
              <Icon name="shopping_cart" className="text-[22px]" />
              {cartItems.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#4C0816] text-white text-[10px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center shadow-md animate-in zoom-in-75 duration-200">
                  {cartItems.length}
                </span>
              )}
            </Link>

            {/* User Account / Profile & Guest State */}
            <div className="relative pl-3 border-l border-[#7A3E2D]/20" ref={userMenuRef}>
              {user ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen((prev) => !prev)}
                    className="flex items-center gap-2 text-xs font-semibold text-[#4C0816] hover:opacity-80 transition-opacity cursor-pointer group"
                    title="Account options"
                  >
                    <div className="w-8 h-8 rounded-full bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-xs border border-[#7A3E2D]/30 group-hover:scale-105 transition-transform">
                      {user.name.charAt(0)}
                    </div>
                    <div className="hidden sm:flex flex-col text-left">
                      <span className="font-bold text-[#280006] leading-tight truncate max-w-[120px]">
                        {user.name}
                      </span>
                      <span className="text-[10px] text-[#C9A45C] font-semibold flex items-center gap-0.5">
                        <span>Member Customer</span>
                      </span>
                    </div>
                    <Icon
                      name={isUserMenuOpen ? "expand_less" : "expand_more"}
                      className="text-[16px] text-[#71594D]"
                    />
                  </button>

                  {/* Dropdown Menu */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2.5 w-64 bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                      {/* User Header */}
                      <div className="p-3.5 bg-[#FFF8F4] border-b border-[#7A3E2D]/15">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center font-bold text-sm">
                            {user.name.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-[#4C0816] truncate">
                              {user.name}
                            </p>
                            <p className="text-[10px] text-[#71594D] truncate">
                              {user.email || user.phone}
                            </p>
                            <span className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-full bg-[#EDCDBE]/50 text-[#4C0816] text-[9px] font-bold">
                              Member Customer
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Menu Items */}
                      <div className="p-1.5 space-y-0.5">
                        <Link
                          href="/profile"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#280006] hover:bg-[#FFF8F4] hover:text-[#4C0816] transition-colors"
                        >
                          <Icon name="person" className="text-[18px] text-[#71594D]" />
                          <span>Member Profile</span>
                        </Link>
                        <Link
                          href="/track"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#280006] hover:bg-[#FFF8F4] hover:text-[#4C0816] transition-colors"
                        >
                          <Icon name="search" className="text-[18px] text-[#71594D]" />
                          <span>Track Order Progress</span>
                        </Link>
                      </div>

                      {/* Sign Out */}
                      <div className="p-1.5 border-t border-[#7A3E2D]/10 bg-[#FFF8F4]/40">
                        <button
                          type="button"
                          onClick={() => {
                            logout();
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-[#BA1A1A] hover:bg-[#BA1A1A]/10 transition-colors cursor-pointer text-left"
                        >
                          <Icon name="logout" className="text-[18px]" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#4C0816] text-[#4C0816] text-xs font-bold hover:bg-[#4C0816] hover:text-white transition-all shadow-sm"
                  >
                    <Icon name="person" className="text-[16px]" />
                    <span>Sign In</span>
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#4C0816] text-[#FFF8F4] text-xs font-bold hover:bg-[#280006] transition-all shadow-sm"
                  >
                    <span>Register</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
