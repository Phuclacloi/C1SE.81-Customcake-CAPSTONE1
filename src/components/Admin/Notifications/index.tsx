"use client";

import React, { useState, useMemo } from "react";
import { useNotificationStore } from "@/stores/notificationStore";
import { NotificationItem, NotificationType } from "@/types/notification";

export default function AdminNotificationsView() {
  const { notifications, addNotification, deleteNotification } = useNotificationStore();

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("ALL");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<NotificationItem | null>(null);

  // Form State (Admin Announcements are strictly for ALL CUSTOMERS)
  const [formType, setFormType] = useState<"PROMOTION" | "NEW_CAKE" | "EVENT">("PROMOTION");
  const [formTitle, setFormTitle] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Quick Template Injector (Full English - No Redirect Links)
  const applyTemplate = (type: "PROMOTION" | "NEW_CAKE" | "EVENT", title: string, msg: string) => {
    setFormType(type);
    setFormTitle(title);
    setFormMessage(msg);
    setFormError(null);
  };

  // Filtered Notifications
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

  // Metric Counts
  const counts = useMemo(() => {
    const total = notifications.length;
    const promo = notifications.filter((n) => n.type === "PROMOTION").length;
    const newCake = notifications.filter((n) => n.type === "NEW_CAKE").length;
    const event = notifications.filter((n) => n.type === "EVENT").length;
    const order = notifications.filter((n) => n.type === "ORDER_STATUS").length;
    return { total, promo, newCake, event, order };
  }, [notifications]);

  // Handle Form Submit (Broadcast to ALL Customers: userId = null, linkUrl = null)
  const handleBroadcastSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError("Please enter an announcement title.");
      return;
    }
    if (!formMessage.trim()) {
      setFormError("Please enter the announcement message content.");
      return;
    }

    addNotification({
      userId: null, // Always broadcast to all customers
      title: formTitle.trim(),
      message: formMessage.trim(),
      type: formType,
      linkUrl: null, // No redirect link needed
    });

    setIsModalOpen(false);
    setFormTitle("");
    setFormMessage("");
    setFormError(null);
    showToast(`✓ Published "${formTitle.trim()}" to all customers!`);
  };

  // Handle Delete
  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const title = deleteTarget.title;
    deleteNotification(deleteTarget.id);
    setDeleteTarget(null);
    showToast(`✓ Retracted notification "${title}".`);
  };

  // Helper formatting time (Full English)
  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  // Helper get Type Meta (Full English)
  const getTypeMeta = (type: NotificationType) => {
    switch (type) {
      case "PROMOTION":
        return {
          label: "Promotion",
          icon: "local_offer",
          badgeBg: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
          previewBg: "bg-[#FFDEA4] text-[#280006]",
        };
      case "NEW_CAKE":
        return {
          label: "New Cake Launch",
          icon: "auto_awesome",
          badgeBg: "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]",
          previewBg: "bg-[#EDCDBE] text-[#4C0816]",
        };
      case "EVENT":
        return {
          label: "Atelier Event",
          icon: "celebration",
          badgeBg: "bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]",
          previewBg: "bg-[#D1FAE5] text-[#065F46]",
        };
      case "ORDER_STATUS":
        return {
          label: "Order Status (Auto)",
          icon: "cake",
          badgeBg: "bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE]",
          previewBg: "bg-[#FDDCCC] text-[#7A3E2D]",
        };
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-[1600px] mx-auto flex flex-col gap-5">
      {/* 1. Clean Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div className="flex flex-col">
          <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#280006] tracking-tight">
            Notifications
          </h2>
          <p className="text-xs text-[#71594D]">
            Manage customer announcements and review real-time order status tracking.
          </p>
        </div>

        <button
          onClick={() => {
            setIsModalOpen(true);
            setFormError(null);
          }}
          type="button"
          className="shrink-0 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#4C0816] hover:bg-[#58111A] text-[#FFDEA4] font-headline font-bold text-xs shadow-md transition-all border border-[#C9A45C]/30 hover:scale-[1.02] cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">add_alert</span>
          <span>+ Create Notification</span>
        </button>
      </div>

      {/* 2. Toolbar: Search & Filter Tabs */}
      <div className="bg-white p-4 rounded-xl border border-[#7A3E2D]/20 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {[
            { id: "ALL", label: `All Feeds (${counts.total})` },
            { id: "PROMOTION", label: `Promotions (${counts.promo})` },
            { id: "NEW_CAKE", label: `New Cakes (${counts.newCake})` },
            { id: "EVENT", label: `Events (${counts.event})` },
            { id: "ORDER_STATUS", label: `Live Order Status (${counts.order})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedTypeFilter(tab.id)}
              type="button"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                selectedTypeFilter === tab.id
                  ? "bg-[#4C0816] text-[#FFDEA4] shadow-xs"
                  : "bg-[#FFF8F4] text-[#71594D] hover:bg-[#EDCDBE]/40"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#71594D] text-[18px]">
            search
          </span>
          <input
            type="text"
            placeholder="Search title, message..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded-lg text-xs text-[#280006] placeholder-[#71594D]/60 focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
          />
        </div>
      </div>

      {/* 5. Table of Notifications */}
      <div className="bg-white rounded-2xl border border-[#7A3E2D]/20 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFF8F4] border-b border-[#7A3E2D]/20 text-[#71594D] font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 min-w-[320px]">Notification Content</th>
                <th className="py-3.5 px-4">Audience / Origin</th>
                <th className="py-3.5 px-4">Timestamp</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/10 text-[#280006]">
              {filteredList.length > 0 ? (
                filteredList.map((notif) => {
                  const meta = getTypeMeta(notif.type);
                  const isBroadcast = notif.userId === null;

                  return (
                    <tr key={notif.id} className="hover:bg-[#FFF8F4]/50 transition-colors">
                      {/* 1. Category Badge */}
                      <td className="py-3.5 px-4 align-top">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.badgeBg}`}
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            {meta.icon}
                          </span>
                          <span>{meta.label}</span>
                        </span>
                      </td>

                      {/* 2. Title & Message */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold text-[#280006] text-[13px]">
                            {notif.title}
                          </span>
                          <p className="text-[#544243] text-xs leading-relaxed max-w-2xl">
                            {notif.message}
                          </p>
                        </div>
                      </td>

                      {/* 3. Audience / Origin */}
                      <td className="py-3.5 px-4 align-top">
                        {isBroadcast ? (
                          <div className="inline-flex items-center gap-1.5 bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] px-2.5 py-1 rounded-full font-bold text-[11px]">
                            <span className="material-symbols-outlined text-[14px]">public</span>
                            <span>All Customers (Broadcast)</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1] px-2.5 py-1 rounded-full font-mono text-[11px]">
                            <span className="material-symbols-outlined text-[14px]">bolt</span>
                            <span>Automated Tracker: {notif.userId}</span>
                          </div>
                        )}
                      </td>

                      {/* 4. Date */}
                      <td className="py-3.5 px-4 align-top text-[#71594D] text-[11px] whitespace-nowrap font-mono">
                        {formatTime(notif.createdAt)}
                      </td>

                      {/* 5. Actions */}
                      <td className="py-3.5 px-4 align-top text-right">
                        <button
                          onClick={() => setDeleteTarget(notif)}
                          type="button"
                          title="Retract / Delete from customer feed"
                          className="p-1.5 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] transition-colors inline-flex items-center justify-center cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#71594D] text-sm">
                    No notifications matched your current filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Modal: Create Broadcast Notification (Broadcasts 100% to All Customers) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-2xl border border-[#7A3E2D]/30 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-5 bg-[#4C0816] text-[#FFF8F4] flex items-center justify-between border-b border-[#C9A45C]/30">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[#FFDEA4] text-[22px]">
                  campaign
                </span>
                <div>
                  <h3 className="font-headline font-bold text-lg text-[#FFDEA4]">
                    Create Customer Notification
                  </h3>
                  <p className="text-xs text-[#EDCDBE]">
                    Broadcasts directly to all customer accounts (<code className="font-mono text-[#FFDEA4]">user_id = NULL</code>).
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                type="button"
                className="w-8 h-8 rounded-full bg-[#280006]/60 hover:bg-[#280006] text-[#EDCDBE] hover:text-[#FFF8F4] flex items-center justify-center transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleBroadcastSubmit} className="p-6 overflow-y-auto flex flex-col gap-5 flex-1">
              {formError && (
                <div className="p-3 bg-[#FEE2E2] border border-[#FECACA] rounded-xl text-xs text-[#991B1B] font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">error</span>
                  <span>{formError}</span>
                </div>
              )}

              {/* Quick Template Buttons */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider">
                  Quick Templates (1-Click Fill)
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      applyTemplate(
                        "PROMOTION",
                        "15% Discount on Autumn Celebration Cakes",
                        "Use code CELEBRATE15 at checkout to enjoy 15% off any custom cake paid with VietQR SePay."
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] text-xs font-semibold transition-colors flex items-center gap-1 border border-[#FDE68A] cursor-pointer"
                  >
                    <span>🎁 15% Autumn Promo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyTemplate(
                        "NEW_CAKE",
                        "New Botanical Buttercream Collection Launch",
                        "Explore 8 handcrafted botanical floral cake designs now available in our online catalog."
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] text-xs font-semibold transition-colors flex items-center gap-1 border border-[#FECACA] cursor-pointer"
                  >
                    <span>🎂 New Botanical Menu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyTemplate(
                        "EVENT",
                        "Holiday Intake Cap: Max 20 Orders on Oct 20",
                        "To preserve artisanal quality, our atelier will accept a maximum of 20 custom cakes for October 20th delivery."
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#D1FAE5] hover:bg-[#A7F3D0] text-[#065F46] text-xs font-semibold transition-colors flex items-center gap-1 border border-[#A7F3D0] cursor-pointer"
                  >
                    <span>⏰ Holiday Intake Limit</span>
                  </button>
                </div>
              </div>

              {/* Type Selector (Only 3 Broadcast Types for Admin) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider">
                  Category *
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(["PROMOTION", "NEW_CAKE", "EVENT"] as const).map((t) => {
                    const meta = getTypeMeta(t);
                    const isSelected = formType === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setFormType(t)}
                        className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#4C0816] text-[#FFDEA4] border-[#4C0816] shadow-xs"
                            : "bg-white text-[#71594D] border-[#7A3E2D]/20 hover:bg-[#FFF8F4]"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {meta.icon}
                        </span>
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-bold text-[#71594D] uppercase tracking-wider">
                    Title *
                  </label>
                  <span className="text-[#71594D]/60 text-[11px] font-mono">
                    {formTitle.length}/150
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={150}
                  placeholder="e.g. 15% Off Autumn Wedding Cakes..."
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded-lg text-xs font-bold text-[#280006] focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
                />
              </div>

              {/* Message Content */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider">
                  Message Content *
                </label>
                <textarea
                  rows={3}
                  placeholder="Enter the full announcement text that will appear in the customer notification bell popover..."
                  value={formMessage}
                  onChange={(e) => setFormMessage(e.target.value)}
                  className="w-full p-3 bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded-lg text-xs text-[#280006] leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
                />
              </div>

              {/* Live Preview on Customer Header Popover */}
              <div className="flex flex-col gap-1.5 p-4 bg-[#F8FAFC] rounded-xl border border-[#CBD5E1]">
                <div className="flex items-center justify-between text-xs font-bold text-[#475569]">
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-[#4C0816]">
                      visibility
                    </span>
                    <span>Live Customer Storefront Popover Preview</span>
                  </span>
                  <span className="text-[10px] uppercase font-mono text-[#64748b]">
                    Delivered to All Customers
                  </span>
                </div>

                <div className="mt-2 p-3.5 bg-white rounded-xl border border-[#7A3E2D]/20 shadow-xs flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      getTypeMeta(formType).previewBg
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {getTypeMeta(formType).icon}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-[#280006] truncate">
                        {formTitle || "Notification Title will appear here"}
                      </h4>
                      <span className="w-2 h-2 rounded-full bg-[#4C0816] shrink-0" />
                    </div>
                    <p className="text-[11px] text-[#544243] leading-snug mt-0.5 line-clamp-2">
                      {formMessage || "Announcement message content will render here for customers..."}
                    </p>
                    <span className="text-[10px] text-[#71594D]/70 mt-1 block font-mono">
                      Just now
                    </span>
                  </div>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#7A3E2D]/20">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#71594D] hover:bg-[#F3EDE9] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4C0816] hover:bg-[#58111A] text-[#FFDEA4] font-headline font-bold text-xs shadow-md transition-all border border-[#C9A45C]/30 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">send</span>
                  <span>Send Notification</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Modal: Confirm Delete */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl w-full max-w-md border border-[#7A3E2D]/30 shadow-2xl p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3 text-[#991B1B]">
              <div className="w-10 h-10 rounded-full bg-[#FEE2E2] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">delete</span>
              </div>
              <div>
                <h3 className="font-headline font-bold text-lg text-[#280006]">
                  Retract Notification?
                </h3>
                <span className="text-xs text-[#71594D]">This action cannot be undone</span>
              </div>
            </div>

            <p className="text-xs text-[#544243] leading-relaxed">
              Are you sure you want to retract and remove{" "}
              <strong className="text-[#280006]">"{deleteTarget.title}"</strong> from customer notification feeds?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#71594D] hover:bg-[#F3EDE9] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
              >
                Confirm Retraction
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#280006] text-[#FFDEA4] px-4 py-3 rounded-xl border border-[#C9A45C]/40 shadow-2xl text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-bottom-3 duration-200">
          <span className="material-symbols-outlined text-[#C9A45C] text-[18px]">
            check_circle
          </span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
