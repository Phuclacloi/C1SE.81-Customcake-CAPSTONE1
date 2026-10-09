import { create } from "zustand";
import { CustomCakeOrder, OrderStatus, QAPhotoRecord } from "@/types/order";
import { initialMockOrders } from "@/data/mockOrders";

interface OrderState {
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

  updateOrderStatus: (orderId, status, extraData = {}) =>
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString(), ...extraData } : o
      ),
    })),

  approveSalesOrder: (orderId, staffCode) =>
    set((state) => ({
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
    })),

  rejectSalesOrder: (orderId) =>
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: "REJECTED_FEASIBILITY",
              updatedAt: new Date().toISOString(),
            }
          : o
      ),
    })),

  completeBakingSponge: (orderId, staffCode) =>
    set((state) => ({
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
    })),

  startDecorating: (orderId, staffCode) =>
    set((state) => ({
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
    })),

  submitQAPhotos: (orderId, qaPhotos) =>
    set((state) => ({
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
    })),
}));
