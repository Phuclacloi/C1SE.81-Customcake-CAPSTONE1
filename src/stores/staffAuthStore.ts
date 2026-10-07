import { create } from "zustand";
import { StaffAccount, UserRole } from "@/types/staff";
import { mockStaffAccounts } from "@/data/mockStaff";

interface StaffAuthState {
  currentStaff: StaffAccount;
  switchRole: (role: UserRole) => void;
}

// Default to Kitchen Head Baker (Ta Quoc Thong) for Kitchen Station
const defaultKitchenStaff =
  mockStaffAccounts.find((s) => s.role === "KITCHEN_STAFF") || mockStaffAccounts[0];

export const useStaffAuthStore = create<StaffAuthState>((set) => ({
  currentStaff: defaultKitchenStaff,
  switchRole: (role) => {
    const found = mockStaffAccounts.find((s) => s.role === role);
    if (found) {
      set({ currentStaff: found });
    }
  },
}));
