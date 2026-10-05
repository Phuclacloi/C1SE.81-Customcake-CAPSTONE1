import { create } from "zustand";
import { OrderItem } from "@/types/order";

interface CartState {
  items: OrderItem[];
  addItem: (item: OrderItem) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  getCakeTotal: () => number;
  getCashGiftTotal: () => number;
  getGrandTotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  addItem: (item) => set((state) => ({ items: [...state.items, item] })),
  removeItem: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
  clearCart: () => set({ items: [] }),
  getCakeTotal: () => {
    return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  },
  getCashGiftTotal: () => {
    return get().items.reduce((sum, item) => sum + (item.customization?.cashGiftAmount || 0) * item.quantity, 0);
  },
  getGrandTotal: () => {
    return get().getCakeTotal() + get().getCashGiftTotal();
  },
}));
