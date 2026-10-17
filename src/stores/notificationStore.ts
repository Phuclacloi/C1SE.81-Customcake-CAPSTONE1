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
    title: "Mùa Bánh Cưới Thu Đông 2026",
    message: "Ra mắt bộ sưu tập bánh cưới nghệ nhân với 12 phong cách hoa kem bơ Hoàng gia. Ưu đãi 10% khi đặt trước 7 ngày.",
    type: "NEW_CAKE",
    linkUrl: "/menu",
    createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(), // 25 mins ago
  },
  {
    id: "notif-002",
    userId: null, // Broadcast to all customers
    title: "Ưu Đãi Thanh Toán VietQR SePay 100%",
    message: "Nhập mã ATELIER10 để được giảm 10% tổng đơn hàng khi thanh toán chuyển khoản qua mã VietQR Napas 247.",
    type: "PROMOTION",
    linkUrl: "/menu",
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(), // 1.5 hours ago
  },
  {
    id: "notif-003",
    userId: "cust-current", // Personalized order update
    title: "Xưởng Đang Nướng Cốt Bánh (Kitchen)",
    message: "Đơn hàng #ORD-8942 của bạn đã được Thợ bếp tiếp nhận và đang nướng cốt bánh Chiffon Trà Xanh tại lò 02.",
    type: "ORDER_STATUS",
    linkUrl: "/track/ORD-8942",
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(), // 3 hours ago
  },
  {
    id: "notif-004",
    userId: null, // Broadcast to all customers
    title: "Thông Báo Lịch Nhận Bánh Ngày Lễ 20/10",
    message: "Xưởng chỉ nhận tối đa 20 đơn bánh tùy biến nghệ nhân trong ngày 20/10 để đảm bảo độ tỉ mỉ. Quý khách vui lòng đặt sớm.",
    type: "EVENT",
    linkUrl: "/studio",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 day ago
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
