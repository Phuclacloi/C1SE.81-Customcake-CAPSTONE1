import { create } from "zustand";
import { CustomCakeOrder, OrderStatus, QAPhotoRecord } from "@/types/order";
import { initialMockOrders } from "@/data/mockOrders";
import { useNotificationStore } from "@/stores/notificationStore";

interface OrderState {
  setOrders: (orders: CustomCakeOrder[]) => void;
  addOrder: (order: CustomCakeOrder) => void;
  orders: CustomCakeOrder[];
  selectedOrder: CustomCakeOrder | null;
  setSelectedOrder: (order: CustomCakeOrder | null) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus, extraData?: Partial<CustomCakeOrder>) => void;
  approveSalesOrder: (orderId: string, staffCode: string) => void;
  rejectSalesOrder: (orderId: string, reason: string) => void;
  completeBakingSponge: (orderId: string, staffCode: string) => void;
  startDecorating: (orderId: string, staffCode: string) => void;
  submitQAPhotos: (orderId: string, qaRecord: QAPhotoRecord) => void;
}

export const useOrderStore = create<OrderState>((set) => ({
  orders: initialMockOrders,
  selectedOrder: null,

  setSelectedOrder: (selectedOrder) => set({ selectedOrder }),
  setOrders: (orders) => set({ orders }),
  addOrder: (order) => set((state) => ({ orders: [order, ...state.orders] })),

  updateOrderStatus: (orderId, status, extraData = {}) =>
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString(), ...extraData } : o
      ),
    })),

  approveSalesOrder: (orderId, staffCode) =>
    set((state) => {
      const target = state.orders.find((o) => o.id === orderId);
      if (target) {
        useNotificationStore.getState().addNotification({
          userId: target.customerId || "cust-current",
          title: `Order #${target.orderCode || target.id} Approved`,
          message: `Sales Staff [${staffCode}] verified feasibility. Your custom cake order is approved and sent to Kitchen Station.`,
          type: "ORDER_STATUS",
          linkUrl: `/track/${target.orderCode || target.id}`,
        });
      }
      return {
        orders: state.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: "APPROVED_IN_PRODUCTION",
                salesStaffApprovedBy: staffCode,
                salesApprovedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              }
            : o
        ),
      };
    }),

  rejectSalesOrder: (orderId) =>
    set((state) => {
      const target = state.orders.find((o) => o.id === orderId);
      if (target) {
        useNotificationStore.getState().addNotification({
          userId: target.customerId || "cust-current",
          title: `Order #${target.orderCode || target.id} Requires Adjustment`,
          message: `Our Sales Staff reviewed your design. Please check your contact phone for support.`,
          type: "ORDER_STATUS",
          linkUrl: `/track/${target.orderCode || target.id}`,
        });
      }
      return {
        orders: state.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: "REJECTED_FEASIBILITY",
                updatedAt: new Date().toISOString(),
              }
            : o
        ),
      };
    }),

  completeBakingSponge: (orderId, staffCode) =>
    set((state) => {
      const target = state.orders.find((o) => o.id === orderId);
      if (target) {
        useNotificationStore.getState().addNotification({
          userId: target.customerId || "cust-current",
          title: `Kitchen Finished Baking #${target.orderCode || target.id}`,
          message: `Baker [${staffCode}] completed baking your cake sponge. It is now cooling and queued for Decorator Station.`,
          type: "ORDER_STATUS",
          linkUrl: `/track/${target.orderCode || target.id}`,
        });
      }
      return {
        orders: state.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: "SPONGE_READY_FOR_DECOR",
                kitchenStaffAssigned: staffCode,
                bakingCompletedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              }
            : o
        ),
      };
    }),

  startDecorating: (orderId, staffCode) =>
    set((state) => {
      const target = state.orders.find((o) => o.id === orderId);
      if (target) {
        useNotificationStore.getState().addNotification({
          userId: target.customerId || "cust-current",
          title: `Decorator In Progress #${target.orderCode || target.id}`,
          message: `Artisan Decorator [${staffCode}] has claimed your cake and is currently sculpting frosting and details.`,
          type: "ORDER_STATUS",
          linkUrl: `/track/${target.orderCode || target.id}`,
        });
      }
      return {
        orders: state.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: "DECORATING",
                decoratorStaffAssigned: staffCode,
                updatedAt: new Date().toISOString(),
              }
            : o
        ),
      };
    }),

  submitQAPhotos: (orderId, qaPhotos) =>
    set((state) => {
      const target = state.orders.find((o) => o.id === orderId);
      if (target) {
        useNotificationStore.getState().addNotification({
          userId: target.customerId || "cust-current",
          title: `Cake Ready & QA Verified #${target.orderCode || target.id}`,
          message: `Your custom cake passed 360° inspection and is boxed for pickup/delivery!`,
          type: "ORDER_STATUS",
          linkUrl: `/track/${target.orderCode || target.id}`,
        });
      }
      return {
        orders: state.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: "QA_PHOTOS_SUBMITTED",
                qaPhotos,
                updatedAt: new Date().toISOString(),
              }
            : o
        ),
      };
    }),
}));
