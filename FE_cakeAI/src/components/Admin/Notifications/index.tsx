"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useNotificationStore } from "@/stores/notificationStore";

export default function AdminNotificationsView() {
  const {
    notifications,
    fetchNotifications,
    addNotification,
    deleteNotification,
  } = useNotificationStore();

  const [isComposeModalOpen, setIsComposeModalOpen] = useState(false);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [formTitle, setFormTitle] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [formType, setFormType] = useState<"PROMOTION" | "NEW_CAKE" | "EVENT">("PROMOTION");
  const [formLink, setFormLink] = useState("/menu");
  const [isSending, setIsSending] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchNotifications();
    const onRefresh = () => fetchNotifications();
    window.addEventListener("admin-refresh", onRefresh);
    return () => window.removeEventListener("admin-refresh", onRefresh);
  }, [fetchNotifications]);

  const applyTemplate = (
    type: "PROMOTION" | "NEW_CAKE" | "EVENT",
    title: string,
    msg: string,
    link: string
  ) => {
    setFormType(type);
    setFormTitle(title);
    setFormMessage(msg);
    setFormLink(link);
  };

  const filteredList = useMemo(() => {
    return notifications.filter((n) => {
      const matchType = selectedTypeFilter === "ALL" || n.type === selectedTypeFilter;
      const matchSearch =
        searchQuery.trim() === "" ||
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.message.toLowerCase().includes(searchQuery.toLowerCase());
      return matchType && matchSearch;
    });
  }, [notifications, selectedTypeFilter, searchQuery]);

  const counts = useMemo(() => {
    const total = notifications.length;
    const promo = notifications.filter((n) => n.type === "PROMOTION").length;
    const newCake = notifications.filter((n) => n.type === "NEW_CAKE").length;
    const event = notifications.filter((n) => n.type === "EVENT").length;
    const order = notifications.filter((n) => n.type === "ORDER_STATUS").length;
    return { total, promo, newCake, event, order };
  }, [notifications]);

  const handleBroadcastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formMessage.trim()) return;
    setIsSending(true);
    await addNotification({
      userId: null,
      title: formTitle.trim(),
      message: formMessage.trim(),
      type: formType,
      linkUrl: formLink || "/menu",
    });
    setIsSending(false);
    setBannerMsg(
      `Broadcasted "${formTitle.trim()}" to Customer Storefront Bell Icon.`
    );
    setFormTitle("");
    setFormMessage("");
    setIsComposeModalOpen(false);
  };

  const handleDelete = async (id: string, title: string) => {
    await deleteNotification(id);
    setBannerMsg(`Removed notification: "${title}".`);
  };

  const getTypeMeta = (type: string) => {
    switch (type) {
      case "PROMOTION":
        return {
          label: "Promotion",
          icon: "local_offer",
          badgeBg: "bg-[#FEF3C7] text-[#92400E]",
        };
      case "NEW_CAKE":
        return {
          label: "New Cake",
          icon: "bakery_dining",
          badgeBg: "bg-[#D8F3DC] text-[#2D6A4F]",
        };
      case "EVENT":
        return {
          label: "Atelier Event",
          icon: "campaign",
          badgeBg: "bg-[#F3EDE9] text-[#4C0816]",
        };
      default:
        return {
          label: "Order Update",
          icon: "cake",
          badgeBg: "bg-[#E0E7FF] text-[#3730A3]",
        };
    }
  };

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      {/* Clean Header Bar with Direct Modal Trigger */}
      <section className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-lg font-bold text-[#280006]">
            Customer Storefront Notifications Hub
          </h2>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsComposeModalOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">campaign</span>
            <span>+ Compose Announcement</span>
          </button>

          <span className="px-3 py-1.5 rounded-md bg-[#F3EDE9] text-[#4C0816] font-mono text-xs font-bold">
            {counts.total} Total Notifications
          </span>
        </div>
      </section>

      {/* Status Alert */}
      {bannerMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">check_circle</span>
            <span>{bannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Full-Width Expansive Notifications Feed Table / Card Section */}
      <section className="w-full bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-[#7A3E2D]/10">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "ALL", label: `All (${counts.total})` },
              { id: "PROMOTION", label: `Promotions (${counts.promo})` },
              { id: "NEW_CAKE", label: `New Cakes (${counts.newCake})` },
              { id: "EVENT", label: `Atelier Notices (${counts.event})` },
              { id: "ORDER_STATUS", label: `Order Status (${counts.order})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedTypeFilter(tab.id)}
                className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                  selectedTypeFilter === tab.id
                    ? "bg-[#4C0816] text-[#FFF8F4]"
                    : "bg-[#F3EDE9] text-[#71594D] hover:text-[#280006]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[240px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notifications..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg focus:outline-none focus:border-[#4C0816]"
            />
            <span className="material-symbols-outlined text-[16px] text-[#71594D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
          </div>
        </div>

        {/* Notifications Stream Cards */}
        <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
          {filteredList.map((n) => {
            const meta = getTypeMeta(n.type);
            return (
              <div
                key={n.id}
                className="p-3.5 rounded-xl border border-[#7A3E2D]/15 bg-[#FFF8F4]/50 hover:bg-[#FFF8F4] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#7A3E2D]/20 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[17px] text-[#4C0816]">
                      {meta.icon}
                    </span>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.badgeBg}`}>
                        {meta.label}
                      </span>
                      <h4 className="font-bold text-xs text-[#280006] truncate">
                        {n.title}
                      </h4>
                      <span className="text-[10px] text-[#71594D] font-mono">
                        {new Date(n.createdAt).toLocaleDateString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-[#71594D] line-clamp-2">{n.message}</p>
                    {n.linkUrl && (
                      <Link
                        href={n.linkUrl}
                        className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#4C0816] hover:underline"
                      >
                        <span>Target: {n.linkUrl}</span>
                        <span className="material-symbols-outlined text-[12px]">north_east</span>
                      </Link>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleDelete(n.id, n.title)}
                    className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
          {filteredList.length === 0 && (
            <div className="py-12 text-center text-xs text-[#71594D]">
              No notifications found matching filter.
            </div>
          )}
        </div>
      </section>

      {/* Pop-up Modal: Compose Broadcast Announcement */}
      {isComposeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-7 shadow-2xl border-2 border-[#7A3E2D]/20 relative max-h-[92vh] overflow-y-auto space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C] block">
                  Broadcast Composer
                </span>
                <h3 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                  Compose Storefront Announcement
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsComposeModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Quick Templates */}
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block mb-1.5">
                Quick Preset Templates
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    applyTemplate(
                      "PROMOTION",
                      "Flash Privilege: 15% Off Custom Studio Cakes",
                      "Apply voucher code BIRTHDAY15 at checkout for 15% off your bespoke celebration cake today.",
                      "/studio"
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold cursor-pointer"
                >
                  + Promo Template
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyTemplate(
                      "NEW_CAKE",
                      "New Kyoto Uji Matcha & Valrhona Ganache Series",
                      "Our pastry chefs have unveiled the new ceremonial Uji Matcha and 70% Valrhona chocolate sponge series.",
                      "/menu"
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold cursor-pointer"
                >
                  + New Cake Template
                </button>
              </div>
            </div>

            <form onSubmit={handleBroadcastSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Category
                  </label>
                  <select
                    value={formType}
                    onChange={(e) =>
                      setFormType(e.target.value as "PROMOTION" | "NEW_CAKE" | "EVENT")
                    }
                    className="w-full px-3 py-2 font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  >
                    <option value="PROMOTION">Promotion Offer</option>
                    <option value="NEW_CAKE">New Cake Launch</option>
                    <option value="EVENT">Atelier Notice</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Target Page Link
                  </label>
                  <select
                    value={formLink}
                    onChange={(e) => setFormLink(e.target.value)}
                    className="w-full px-3 py-2 font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  >
                    <option value="/menu">/menu (Cake Catalog)</option>
                    <option value="/studio">/studio (Custom Studio)</option>
                    <option value="/cart">/cart (Shopping Cart)</option>
                    <option value="/track">/track (Order Tracker)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Headline Title
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Weekend Celebration Privilege"
                  className="w-full px-3.5 py-2 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Notification Message
                </label>
                <textarea
                  rows={3}
                  value={formMessage}
                  onChange={(e) => setFormMessage(e.target.value)}
                  placeholder="Write a clear announcement message for customers..."
                  className="w-full px-3.5 py-2 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  required
                />
              </div>

              <div className="pt-3 border-t border-[#7A3E2D]/15 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsComposeModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#7A3E2D]/30 text-xs font-bold text-[#71594D] hover:bg-[#F3EDE9] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="px-5 py-2 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold shadow-xs cursor-pointer disabled:opacity-60"
                >
                  {isSending ? "Publishing..." : "Broadcast to Bell Icon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
