import { create } from "zustand";
import { StaffAccount, UserRole } from "@/types/staff";
import { mockStaffAccounts } from "@/data/mockStaff";

interface StaffAuthState {
  currentStaff: StaffAccount;
  switchRole: (role: UserRole) => void;
}

export const useStaffAuthStore = create<StaffAuthState>((set) => ({
  currentStaff: mockStaffAccounts[0], // Default to Admin
  switchRole: (role) => {
    const found = mockStaffAccounts.find((s) => s.role === role);
    if (found) {
      set({ currentStaff: found });
    }
  },
}));
