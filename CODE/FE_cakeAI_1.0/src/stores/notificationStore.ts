import { create } from "zustand";
import { NotificationItem, NotificationType } from "@/types/notification";

interface NotificationState {
  notifications: NotificationItem[];
  addNotification: (item: {
    userId?: string | null;
    title: string;
    message: string;
    type: NotificationType;
    linkUrl?: string | null;
  }) => void;
  deleteNotification: (id: string) => void;
}

const INITIAL_MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-001",
    userId: null, // Broadcast to all customers
    title: "Autumn / Winter 2026 Bespoke Wedding Collection",
    message: "Introducing our master artisan wedding cake collection featuring 12 royal buttercream floral designs. Enjoy a 10% privilege on advance bookings.",
    type: "NEW_CAKE",
    linkUrl: "/menu",
    createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
  },
  {
    id: "notif-002",
    userId: null, // Broadcast to all customers
    title: "Exclusive VietQR Transfer Privilege",
    message: "Apply promo code ATELIER10 for 10% off your bespoke order when settling via seamless VietQR Napas 24/7 bank transfer.",
    type: "PROMOTION",
    linkUrl: "/menu",
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
  },
  {
    id: "notif-003",
    userId: "cust-current", // Personalized order update
    title: "Oven Hearth In Session • Order #CAKE-202610-881",
    message: "Your artisanal sponge layers have entered Hearth Deck Oven No. 2, cooling naturally under calibrated atelier temperatures.",
    type: "ORDER_STATUS",
    linkUrl: "/track?code=CAKE-202610-881&phone=0796314574",
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
  },
  {
    id: "notif-004",
    userId: null, // Broadcast to all customers
    title: "Holiday Atelier Booking Schedule Announcement",
    message: "To preserve master artisan craftsmanship, our atelier accepts a maximum of 20 bespoke custom cakes per festive holiday. Reserve your slot early.",
    type: "EVENT",
    linkUrl: "/studio",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: INITIAL_MOCK_NOTIFICATIONS,

  addNotification: (item) =>
    set((state) => ({
      notifications: [
        {
          id: `notif-${Date.now()}`,
          userId: item.userId ?? null,
          title: item.title,
          message: item.message,
          type: item.type,
          linkUrl: item.linkUrl ?? null,
          createdAt: new Date().toISOString(),
        },
        ...state.notifications,
      ],
    })),

  deleteNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),
}));
