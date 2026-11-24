import { create } from "zustand";
import { NotificationItem, NotificationType } from "@/types/notification";
import { getStaffAuthHeaders } from "@/stores/staffAuthStore";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000/api/v1";

interface NotificationState {
  notifications: NotificationItem[];
  fetchNotifications: () => Promise<void>;
  addNotification: (item: {
    userId?: string | null;
    title: string;
    message: string;
    type: NotificationType;
    linkUrl?: string | null;
  }) => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
}

const mapDbType = (rawType: string): NotificationType => {
  const t = (rawType || "").toUpperCase();
  if (t === "PROMOTION") return "PROMOTION";
  if (t === "NEW_CAKE") return "NEW_CAKE";
  if (t === "EVENT" || t === "SYSTEM") return "EVENT";
  return "ORDER_STATUS";
};

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],

  fetchNotifications: async () => {
    try {
      let res = await fetch(`${API_BASE}/client/notifications`, { cache: "no-store" });
      if (!res.ok) {
        res = await fetch(`${API_BASE}/admin/notifications`, {
          cache: "no-store",
          headers: getStaffAuthHeaders(),
        });
      }
      const json = await res.json();
      if (json.status === 1 && Array.isArray(json.data)) {
        const mapped: NotificationItem[] = json.data.map((r: any) => ({
          id: String(r.id || r.notification_id),
          userId: r.audience === "ALL_PATRONS" ? null : "cust-current",
          title: r.title,
          message: r.message,
          type: mapDbType(r.type),
          linkUrl: r.linkUrl || "/home",
          createdAt: r.createdAt || new Date().toISOString(),
        }));
        set({ notifications: mapped });
      }
    } catch {}
  },

  addNotification: async (item) => {
    try {
      const res = await fetch(`${API_BASE}/admin/notifications`, {
        method: "POST",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          title: item.title,
          message: item.message,
          type: item.type,
          audience: "ALL_PATRONS",
          linkUrl: item.linkUrl || "/menu",
        }),
      });
      if (res.ok) {
        await get().fetchNotifications();
      }
    } catch {}
  },

  deleteNotification: async (id) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    }));
    try {
      await fetch(`${API_BASE}/admin/notifications/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: getStaffAuthHeaders(),
      });
    } catch {}
  },
}));

if (typeof window !== "undefined") {
  useNotificationStore.getState().fetchNotifications();
}
