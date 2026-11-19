export type NotificationType = "ORDER_STATUS" | "PROMOTION" | "NEW_CAKE" | "EVENT";

export type NotificationAudience = "ALL_CUSTOMERS" | "SPECIFIC_CUSTOMER";

export interface NotificationItem {
  id: string;
  userId: string | null; // null = Broadcast to all customers
  title: string;
  message: string;
  type: NotificationType;
  linkUrl: string | null;
  createdAt: string; // ISO 8601 string
}
