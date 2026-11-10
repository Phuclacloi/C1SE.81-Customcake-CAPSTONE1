"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useNotificationStore } from "@/stores/notificationStore";
import { NotificationType } from "@/types/notification";

export default function AdminNotificationsView() {
  const { notifications, fetchNotifications, addNotification, deleteNotification } =
    useNotificationStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("ALL");

  const [formType, setFormType] = useState<"PROMOTION" | "NEW_CAKE" | "EVENT">("PROMOTION");
  const [formTitle, setFormTitle] = useState("");
  const [formMessage, setFormMessage] = useState("");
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
      `Broadcasted "${formTitle.trim()}" to PostgreSQL & Customer Storefront Bell Icon.`
    );
    setFormTitle("");
    setFormMessage("");
  };

  const handleDelete = async (id: string, title: string) => {
    await deleteNotification(id);
    setBannerMsg(`Removed notification "${title}" from Customer Storefront feed.`);
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const getTypeMeta = (type: NotificationType) => {
    switch (type) {
      case "PROMOTION":
        return {
          label: "Promotion",
          icon: "local_offer",
          badgeBg: "bg-[#FEF3C7] text-[#92400E]",
        };
      case "NEW_CAKE":
        return {
          label: "New Cake Launch",
          icon: "bakery_dining",
          badgeBg: "bg-[#FEE2E2] text-[#991B1B]",
        };
      case "EVENT":
        return {
          label: "Atelier Notice",
          icon: "celebration",
          badgeBg: "bg-[#D1FAE5] text-[#065F46]",
        };
      case "ORDER_STATUS":
        return {
          label: "Order Update",
          icon: "cake",
          badgeBg: "bg-[#E0E7FF] text-[#3730A3]",
        };
    }
  };

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      <section className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-lg font-bold text-[#280006]">
            Customer Storefront Notifications Hub
          </h2>
          <p className="text-xs text-[#71594D] mt-0.5">
            Announcements published here appear immediately in the Bell Icon dropdown on the Customer GUI.
          </p>
        </div>
        <span className="px-3 py-1 rounded-md bg-[#F3EDE9] text-[#4C0816] font-mono text-xs font-bold">
          {counts.total} Total Notifications
        </span>
      </section>

      {bannerMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">check_circle</span>
            <span>{bannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: "ALL", label: `All (${counts.total})` },
                { id: "PROMOTION", label: `Promo (${counts.promo})` },
                { id: "NEW_CAKE", label: `New Cake (${counts.newCake})` },
                { id: "EVENT", label: `Notice (${counts.event})` },
                { id: "ORDER_STATUS", label: `Order Status (${counts.order})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedTypeFilter(tab.id)}
                  type="button"
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    selectedTypeFilter === tab.id
                      ? "bg-[#4C0816] text-[#FFDEA4]"
                      : "bg-[#F3EDE9] text-[#71594D] hover:text-[#280006]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter notifications..."
              className="w-48 px-2.5 py-1 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/30 text-xs"
            />
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {filteredList.map((n) => {
              const meta = getTypeMeta(n.type);
              return (
                <div
                  key={n.id}
                  className="p-3 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/20 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-[16px]">{meta.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-[#280006]">{n.title}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${meta.badgeBg}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-[10px] font-mono text-[#71594D]">
                          {formatTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#71594D] mt-1 leading-relaxed">{n.message}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(n.id, n.title)}
                    className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-bold shrink-0 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              );
            })}
            {filteredList.length === 0 && (
              <div className="py-8 text-center text-xs text-[#71594D]">
                No notifications found matching filter.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
          <div className="pb-2 border-b border-[#7A3E2D]/10">
            <h3 className="font-headline text-base font-bold text-[#280006]">
              Publish New Customer Notification
            </h3>
            <p className="text-[11px] text-[#71594D]">
              Pushes directly to Customer Storefront Bell Icon (`StorefrontHeader`).
            </p>
          </div>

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
              className="px-2.5 py-1 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold cursor-pointer"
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
              className="px-2.5 py-1 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold cursor-pointer"
            >
              + New Cake Template
            </button>
          </div>

          <form onSubmit={handleBroadcastSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Category
                </label>
                <select
                  value={formType}
                  onChange={(e) =>
                    setFormType(e.target.value as "PROMOTION" | "NEW_CAKE" | "EVENT")
                  }
                  className="w-full px-2.5 py-1.5 font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                >
                  <option value="PROMOTION">Promotion Offer</option>
                  <option value="NEW_CAKE">New Cake Launch</option>
                  <option value="EVENT">Atelier Notice</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                  Target Page
                </label>
                <select
                  value={formLink}
                  onChange={(e) => setFormLink(e.target.value)}
                  className="w-full px-2.5 py-1.5 font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                >
                  <option value="/menu">/menu (Cake Catalog)</option>
                  <option value="/studio">/studio (Custom Studio)</option>
                  <option value="/cart">/cart (Shopping Cart)</option>
                  <option value="/track">/track (Order Tracker)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                Headline Title
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g. Weekend Celebration Privilege"
                className="w-full px-3 py-1.5 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                Notification Message
              </label>
              <textarea
                rows={3}
                value={formMessage}
                onChange={(e) => setFormMessage(e.target.value)}
                placeholder="Write a clear message for customers..."
                className="w-full px-3 py-1.5 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isSending}
              className="w-full py-2 px-4 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs uppercase tracking-wider shadow-xs cursor-pointer"
            >
              {isSending ? "Publishing..." : "Broadcast to Customer Bell Icon"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
