import { create } from "zustand";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
}

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  login: (user: UserProfile) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: {
    id: "CUST-001",
    name: "Thạch Hoài Trang",
    email: "thachtrang@example.com",
    phone: "0774568612",
  },
  isAuthenticated: true,
  login: (user) => set({ user, isAuthenticated: true }),
  logout: () => set({ user: null, isAuthenticated: false }),
}));
