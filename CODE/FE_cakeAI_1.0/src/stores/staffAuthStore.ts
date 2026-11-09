import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { StaffAccount, UserRole } from "@/types/staff";
import { mockStaffAccounts } from "@/data/mockStaff";

interface StaffAuthState {
  currentStaff: StaffAccount;
  switchRole: (role: UserRole) => void;
}

const syncStaffCookies = (staff: StaffAccount) => {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 24 * 7;
  document.cookie = `staff_role=${staff.role}; path=/; max-age=${maxAge}; SameSite=Lax;`;
  document.cookie = `cakeai_role=${staff.role}; path=/; max-age=${maxAge}; SameSite=Lax;`;
  document.cookie = `staff_token=mock-staff-token-${staff.id}; path=/; max-age=${maxAge}; SameSite=Lax;`;
  try {
    localStorage.setItem("staff_role", staff.role);
    localStorage.setItem("staff_id", staff.id);
  } catch (_) {}
};

export const useStaffAuthStore = create<StaffAuthState>()(
  persist(
    (set) => ({
      currentStaff: mockStaffAccounts[0], // Default to Admin
      switchRole: (role) => {
        const found = mockStaffAccounts.find((s) => s.role === role);
        if (found) {
          syncStaffCookies(found);
          set({ currentStaff: found });
        }
      },
    }),
    {
      name: "customcakeai_staff_auth_v1",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.currentStaff) {
          syncStaffCookies(state.currentStaff);
        }
      },
    }
  )
);
