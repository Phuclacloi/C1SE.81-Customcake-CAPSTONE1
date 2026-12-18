"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore, MOCK_MEMBER_USER } from "@/stores/authStore";
import { useNotificationStore } from "@/stores/notificationStore";
import { useClientTranslation } from "@/i18n/useClientTranslation";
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

export default function StorefrontHeader({ hideNav = false }: StorefrontHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const cartItems = useCartStore((s) => s.items);
  const { user, loginAsMember, continueAsGuest, logout, checkAndSyncSession } = useAuthStore();
  const { locale, setLocale, t } = useClientTranslation();

  const cakeMenuItems: CakeMenuItem[] = [
    {
      label: t.header.menuItems.viewAll.label,
      href: "/menu",
      icon: "grid_view",
      description: t.header.menuItems.viewAll.description,
    },
    {
      label: t.header.menuItems.birthday.label,
      href: "/menu?category=birthday",
      icon: "cake",
      description: t.header.menuItems.birthday.description,
    },
    {
      label: t.header.menuItems.wedding.label,
      href: "/menu?category=wedding",
      icon: "celebration",
      description: t.header.menuItems.wedding.description,
    },
    {
      label: t.header.menuItems.anniversary.label,
      href: "/menu?category=anniversary",
      icon: "favorite",
      description: t.header.menuItems.anniversary.description,
    },
    {
      label: t.header.menuItems.snacks.label,
      href: "/menu?category=snacks",
      icon: "cookie",
      description: t.header.menuItems.snacks.description,
    },
  ];

  const storeNotifications = useNotificationStore((s) => s.notifications);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const [lastViewedAt, setLastViewedAt] = useState<number>(0);

  useEffect(() => {
    checkAndSyncSession();
    fetchNotifications();
    const timer = setInterval(() => {
      fetchNotifications();
    }, 10000);
    return () => clearInterval(timer);
  }, [fetchNotifications]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("customcakeai_last_notif_view");
      if (saved) {
        setLastViewedAt(parseInt(saved, 10));
      }
    } catch {}
  }, []);

  const unreadCount = storeNotifications.filter(
    (n) => new Date(n.createdAt).getTime() > lastViewedAt
  ).length;

  const handleOpenNotifications = () => {
    fetchNotifications();
    setShowNotifications((prev) => {
      const next = !prev;
      if (next) {
        const now = Date.now();
        setLastViewedAt(now);
        try {
          localStorage.setItem("customcakeai_last_notif_view", now.toString());
        } catch {}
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
    }
  };

  const getRelativeTime = (isoString: string) => {
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      if (diffMins < 1) return t.header.relativeJustNow;
      if (diffMins < 60) return `${diffMins}${t.header.relativeMinutesAgo}`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}${t.header.relativeHoursAgo}`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}${t.header.relativeDaysAgo}`;
    } catch {
      return t.header.relativeRecently;
    }
  };

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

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

  const [isTrackMenuOpen, setIsTrackMenuOpen] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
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

  useEffect(() => {
    setIsCakeMenuOpen(false);
    setIsUserMenuOpen(false);
    setIsTrackMenuOpen(false);
    setIsMobileDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (menuTimeoutRef.current) clearTimeout(menuTimeoutRef.current);
      if (trackMenuTimeoutRef.current) clearTimeout(trackMenuTimeoutRef.current);
    };
  }, []);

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

  const navLinks: { key: "home" | "menu" | "studio" | "track"; label: string; href: string }[] = [
    { key: "home", label: t.header.navHome, href: "/home" },
    { key: "menu", label: t.header.navMenu, href: "/menu" },
    { key: "studio", label: t.header.navStudio, href: "/studio" },
    { key: "track", label: t.header.navTrack, href: "/track" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full flex flex-col shadow-sm">
      
      <div className="bg-[#F7F2EB] text-[#544243] text-xs py-2 px-4 text-center font-medium flex items-center justify-between sm:justify-center gap-4 border-b border-[#7A3E2D]/15">
        <span className="flex items-center gap-1.5">
          <Icon name="calendar_month" className="text-[15px] text-[#92400E]" />
          <span className="font-semibold text-[#280006]">{t.header.announcementSchedule}</span>
        </span>
        <span className="hidden sm:inline text-[#7A3E2D]/30 select-none">|</span>
        <span className="hidden md:flex items-center gap-1.5">
          <Icon name="local_shipping" className="text-[15px] text-[#2D6A4F]" />
          <span>
            {t.header.announcementShippingPrefix}{" "}
            <strong className="text-[#2D6A4F] font-bold">{t.header.announcementShippingFree}</strong>
          </span>
        </span>
        <span className="hidden sm:inline text-[#7A3E2D]/30 select-none">|</span>
        <span className="hidden lg:flex items-center gap-1 text-[11px] text-[#71594D]">
          <Icon name="location_on" className="text-[14px] text-[#92400E]" />
          <span>{t.header.announcementAddress}</span>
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

      
      <div className="w-full bg-[#FFF8F4]/95 backdrop-blur-md border-b border-[#7A3E2D]/15">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2">
          
          <Link href="/home" className="flex items-center gap-2 sm:gap-3 group min-w-0 shrink">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center font-bold shadow-md group-hover:scale-105 transition-transform shrink-0">
              <Icon name="cake" className="text-[20px] sm:text-[24px] text-white" />
            </div>
            <div className="min-w-0">
              <span className="font-headline text-lg sm:text-2xl font-bold text-[#4C0816] tracking-tight block truncate">
                {t.common.brandName}
              </span>
              <span className="text-[9px] sm:text-[10px] tracking-widest text-[#71594D] uppercase font-bold block -mt-0.5 sm:-mt-1 truncate">
                {t.common.brandSubtitle}
              </span>
            </div>
          </Link>

          
          {!hideNav && (
            <nav className="hidden md:flex items-center gap-7">
              {navLinks.map((link) => {
                const isActive = pathname.startsWith(link.href);

                if (link.key === "menu") {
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
                        <span>{link.label}</span>
                        <Icon
                          name="expand_more"
                          className={`text-[18px] transition-transform duration-200 ${
                            isCakeMenuOpen ? "rotate-180 text-[#4C0816]" : "group-hover/menu:rotate-180"
                          }`}
                        />
                      </Link>

                      
                      <div
                        className={`absolute top-full left-1/2 -translate-x-1/2 pt-2 w-80 sm:w-96 transition-all duration-200 z-50 ${
                          isCakeMenuOpen
                            ? "visible opacity-100 translate-y-0 pointer-events-auto"
                            : "invisible opacity-0 translate-y-2 pointer-events-none group-hover/menu:visible group-hover/menu:opacity-100 group-hover/menu:translate-y-0 group-hover/menu:pointer-events-auto"
                        }`}
                      >
                        <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-[0_12px_40px_rgba(76,8,22,0.18)] overflow-hidden">
                          
                          <div className="px-4 py-2.5 bg-[#FFF8F4] border-b border-[#7A3E2D]/15 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Icon name="cake" className="text-[#4C0816] text-[16px]" />
                              <span className="font-headline font-bold text-[#4C0816] text-xs uppercase tracking-wider">
                                {t.header.menuDropdownTitle}
                              </span>
                            </div>
                          </div>

                          
                          <div className="max-h-[250px] overflow-y-auto overscroll-contain divide-y divide-[#7A3E2D]/10 scroll-smooth pr-0.5 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-[#F3EDE9] [&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/35 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#4C0816]">
                            {cakeMenuItems.map((item) => (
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
                                </div>
                                <Icon
                                  name="chevron_right"
                                  className="text-[16px] text-[#71594D]/40 group-hover/item:text-[#4C0816] group-hover/item:translate-x-0.5 transition-all"
                                />
                              </Link>
                            ))}
                          </div>

                          
                          <div className="p-2.5 bg-[#F3EDE9] border-t border-[#7A3E2D]/15 text-center">
                            <Link
                              href="/studio"
                              onClick={() => setIsCakeMenuOpen(false)}
                              className="text-xs font-bold text-[#4C0816] hover:underline inline-flex items-center gap-1.5"
                            >
                              <Icon name="palette" className="text-[14px] text-[#C9A45C]" />
                              <span>{t.header.menuDropdownStudioCta}</span>
                              <Icon name="arrow_forward" className="text-[13px]" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                if (link.key === "track") {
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
                        <span>{link.label}</span>
                        <Icon
                          name="expand_more"
                          className={`text-[18px] transition-transform duration-200 ${
                            isTrackMenuOpen ? "rotate-180 text-[#4C0816]" : "group-hover/track:rotate-180"
                          }`}
                        />
                      </Link>

                      
                      <div
                        className={`absolute top-full left-1/2 -translate-x-1/2 pt-2 w-80 sm:w-96 transition-all duration-200 z-50 ${
                          isTrackMenuOpen
                            ? "visible opacity-100 translate-y-0 pointer-events-auto"
                            : "invisible opacity-0 translate-y-2 pointer-events-none group-hover/track:visible group-hover/track:opacity-100 group-hover/track:translate-y-0 group-hover/track:pointer-events-auto"
                        }`}
                      >
                        <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-[0_12px_40px_rgba(76,8,22,0.18)] overflow-hidden">
                          
                          <div className="px-4 py-2.5 bg-[#FFF8F4] border-b border-[#7A3E2D]/15 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Icon name="search" className="text-[#4C0816] text-[16px]" />
                              <span className="font-headline font-bold text-[#4C0816] text-xs uppercase tracking-wider">
                                {t.header.trackDropdownTitle}
                              </span>
                            </div>
                          </div>

                          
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
                                {t.header.trackOrderCodeLabel}
                              </label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none text-[#71594D]">
                                  <Icon name="receipt" className="text-[16px]" />
                                </span>
                                <input
                                  type="text"
                                  required
                                  value={quickTrackCode}
                                  onChange={(e) => setQuickTrackCode(e.target.value.toUpperCase())}
                                  placeholder={t.header.trackOrderCodePlaceholder}
                                  className="w-full h-9 pl-10 pr-3 rounded-lg border border-[#7A3E2D]/30 text-xs font-bold text-[#4C0816] placeholder-[#71594D]/50 focus:outline-none focus:border-[#4C0816] uppercase"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
                                {t.header.trackPhoneLabel}
                              </label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none text-[#71594D]">
                                  <Icon name="call" className="text-[16px]" />
                                </span>
                                <input
                                  type="tel"
                                  required
                                  value={quickTrackPhone}
                                  onChange={(e) => setQuickTrackPhone(e.target.value)}
                                  placeholder={t.header.trackPhonePlaceholder}
                                  className="w-full h-9 pl-10 pr-3 rounded-lg border border-[#7A3E2D]/30 text-xs text-[#1D1B19] placeholder-[#71594D]/50 focus:outline-none focus:border-[#4C0816]"
                                />
                              </div>
                            </div>

                            <button
                              type="submit"
                              className="w-full h-9 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <span>{t.header.trackSubmitBtn}</span>
                              <Icon name="arrow_forward" className="text-[14px]" />
                            </button>
                          </form>

                          
                          <div className="p-2 bg-[#F3EDE9] border-t border-[#7A3E2D]/15 text-center">
                            <Link
                              href="/track"
                              onClick={() => setIsTrackMenuOpen(false)}
                              className="text-xs font-bold text-[#4C0816] hover:underline inline-flex items-center gap-1.5"
                            >
                              <Icon name="travel_explore" className="text-[14px] text-[#C9A45C]" />
                              <span>{t.header.trackFullConciergeLink}</span>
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
                    onClick={() => {
                      if (link.href === "/studio" && pathname === "/studio" && typeof window !== "undefined") {
                        window.dispatchEvent(new Event("cakeai:studio-reset"));
                      }
                    }}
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

          
          <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
            
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleOpenNotifications}
                className="relative p-1.5 sm:p-2 text-[#71594D] hover:text-[#4C0816] transition-colors flex items-center justify-center rounded-full hover:bg-[#EDCDBE]/30 cursor-pointer"
                title={t.header.notificationsTitle}
                aria-label={t.header.notificationsAria}
              >
                <Icon name="notifications" className="text-[20px] sm:text-[22px]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-[#4C0816] text-[#FFF8F4] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-[min(20rem,calc(100vw-1.5rem))] sm:w-96 bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  
                  <div className="p-4 bg-[#FFF8F4] border-b border-[#7A3E2D]/15 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon name="notifications" className="text-[#4C0816] text-[18px]" />
                      <span className="font-headline font-bold text-[#4C0816] text-sm">
                        {t.header.notificationsTitle}
                      </span>
                      {unreadCount > 0 && (
                        <span className="bg-[#4C0816] text-[#FFF8F4] text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          {unreadCount} {t.header.notificationsNewSuffix}
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="text-[11px] font-semibold text-[#71594D] hover:text-[#4C0816] underline transition-colors"
                      >
                        {t.header.notificationsMarkAllRead}
                      </button>
                    )}
                  </div>

                  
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
                          iconName = "bakery_dining";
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
                        {t.header.notificationsEmpty}
                      </div>
                    )}
                  </div>

                  
                  <div className="p-2.5 bg-[#F3EDE9] border-t border-[#7A3E2D]/15 text-center">
                    <Link
                      href="/track"
                      onClick={() => setShowNotifications(false)}
                      className="text-xs font-bold text-[#4C0816] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{t.header.notificationsTrackCta}</span>
                      <Icon name="arrow_forward" className="text-[14px]" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            
            <Link
              href="/cart"
              className="relative p-2 text-[#71594D] hover:text-[#4C0816] transition-colors flex items-center justify-center rounded-full hover:bg-[#EDCDBE]/30"
              title={t.header.viewCartTitle}
            >
              <Icon name="shopping_cart" className="text-[22px]" />
              {cartItems.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#4C0816] text-white text-[10px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center shadow-md animate-in zoom-in-75 duration-200">
                  {cartItems.length}
                </span>
              )}
            </Link>

            {/* Sleek EN | VI Switcher Pill */}
            <div
              role="group"
              aria-label={t.header.languageAriaLabel}
              className="inline-flex items-center rounded-full bg-[#F3EDE9] p-0.5 border border-[#7A3E2D]/20 shadow-sm shrink-0"
            >
              <button
                type="button"
                onClick={() => setLocale("en")}
                aria-pressed={locale === "en"}
                className={`px-2 py-1 rounded-full text-[11px] font-bold tracking-wide transition-all cursor-pointer ${
                  locale === "en"
                    ? "bg-[#4C0816] text-white shadow-sm"
                    : "text-[#71594D] hover:text-[#4C0816]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("vi")}
                aria-pressed={locale === "vi"}
                className={`px-2 py-1 rounded-full text-[11px] font-bold tracking-wide transition-all cursor-pointer ${
                  locale === "vi"
                    ? "bg-[#4C0816] text-white shadow-sm"
                    : "text-[#71594D] hover:text-[#4C0816]"
                }`}
              >
                VI
              </button>
            </div>

            
            <div className="relative pl-3 border-l border-[#7A3E2D]/20" ref={userMenuRef}>
              {user ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen((prev) => !prev)}
                    className="flex items-center gap-2 text-xs font-semibold text-[#4C0816] hover:opacity-80 transition-opacity cursor-pointer group"
                    title={t.header.accountOptionsTitle}
                  >
                    <div className="w-8 h-8 rounded-full bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-xs border border-[#7A3E2D]/30 group-hover:scale-105 transition-transform">
                      {user.name.charAt(0)}
                    </div>
                    <div className="hidden sm:flex flex-col text-left">
                      <span className="font-bold text-[#280006] leading-tight truncate max-w-[120px]">
                        {user.name}
                      </span>
                      <span className="text-[10px] text-[#C9A45C] font-semibold flex items-center gap-0.5">
                        <span>{t.header.memberCustomerBadge}</span>
                      </span>
                    </div>
                    <Icon
                      name={isUserMenuOpen ? "expand_less" : "expand_more"}
                      className="text-[16px] text-[#71594D]"
                    />
                  </button>

                  
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2.5 w-64 bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                      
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
                              {t.header.memberCustomerBadge}
                            </span>
                          </div>
                        </div>
                      </div>

                      
                      <div className="p-1.5 space-y-0.5">
                        <Link
                          href="/profile"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#280006] hover:bg-[#FFF8F4] hover:text-[#4C0816] transition-colors"
                        >
                          <Icon name="person" className="text-[18px] text-[#71594D]" />
                          <span>{t.header.memberProfileLink}</span>
                        </Link>
                        <Link
                          href="/track"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#280006] hover:bg-[#FFF8F4] hover:text-[#4C0816] transition-colors"
                        >
                          <Icon name="search" className="text-[18px] text-[#71594D]" />
                          <span>{t.header.trackOrderProgressLink}</span>
                        </Link>
                      </div>

                      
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
                          <span>{t.header.signOutBtn}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#4C0816] text-[#4C0816] text-xs font-bold hover:bg-[#4C0816] hover:text-white transition-all shadow-sm"
                  >
                    <Icon name="person" className="text-[16px]" />
                    <span>{t.header.signInBtn}</span>
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#4C0816] text-[#FFF8F4] text-xs font-bold hover:bg-[#280006] transition-all shadow-sm"
                  >
                    <span>{t.header.registerBtn}</span>
                  </Link>
                </div>
              )}
            </div>

            {!hideNav && (
              <button
                type="button"
                data-testid="mobile-menu-toggle"
                aria-label="Toggle navigation menu"
                aria-expanded={isMobileDrawerOpen}
                onClick={() => setIsMobileDrawerOpen((prev) => !prev)}
                className="md:hidden p-2 rounded-xl text-[#4C0816] hover:bg-[#EDCDBE]/40 transition-colors flex items-center justify-center cursor-pointer"
              >
                <Icon name={isMobileDrawerOpen ? "close" : "menu"} className="text-[22px]" />
              </button>
            )}
          </div>
        </div>

        {!hideNav && isMobileDrawerOpen && (
          <div
            data-testid="mobile-nav-drawer"
            className="md:hidden bg-[#FFF8F4] border-t border-[#7A3E2D]/15 px-4 py-4 space-y-3 shadow-lg"
          >
            <nav className="flex flex-col space-y-1">
              {navLinks.map((link) => {
                const isActive = pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMobileDrawerOpen(false)}
                    className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between transition-colors ${
                      isActive
                        ? "bg-[#4C0816] text-[#FFF8F4]"
                        : "text-[#280006] hover:bg-[#EDCDBE]/40"
                    }`}
                  >
                    <span>{link.label}</span>
                    <Icon name="chevron_right" className="text-[18px] opacity-75" />
                  </Link>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-[#7A3E2D]/15 flex items-center justify-between">
              <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider">
                {t.header.languageAriaLabel}
              </span>
              <div
                role="group"
                aria-label={t.header.languageAriaLabel}
                className="inline-flex items-center rounded-full bg-[#F3EDE9] p-0.5 border border-[#7A3E2D]/20 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setLocale("en")}
                  aria-pressed={locale === "en"}
                  className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide transition-all cursor-pointer ${
                    locale === "en"
                      ? "bg-[#4C0816] text-white shadow-sm"
                      : "text-[#71594D] hover:text-[#4C0816]"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLocale("vi")}
                  aria-pressed={locale === "vi"}
                  className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide transition-all cursor-pointer ${
                    locale === "vi"
                      ? "bg-[#4C0816] text-white shadow-sm"
                      : "text-[#71594D] hover:text-[#4C0816]"
                  }`}
                >
                  VI
                </button>
              </div>
            </div>

            {!user && (
              <div className="pt-2 border-t border-[#7A3E2D]/15 grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="py-2.5 px-3 rounded-xl border border-[#4C0816] text-[#4C0816] text-xs font-bold text-center hover:bg-[#4C0816] hover:text-white transition-all flex items-center justify-center gap-1.5"
                >
                  <Icon name="person" className="text-[16px]" />
                  <span>{t.header.signInBtn}</span>
                </Link>
                <Link
                  href="/register"
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="py-2.5 px-3 rounded-xl bg-[#4C0816] text-[#FFF8F4] text-xs font-bold text-center hover:bg-[#280006] transition-all flex items-center justify-center"
                >
                  <span>{t.header.registerBtn}</span>
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
