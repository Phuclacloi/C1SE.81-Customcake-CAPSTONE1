import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { StaffAccount, UserRole } from "@/types/staff";
import { mockStaffAccounts } from "@/data/mockStaff";

const API_BASE = "http://localhost:8000/api/v1";

interface StaffAuthState {
  currentStaff: StaffAccount;
  isAuthenticated: boolean;
  setCurrentStaff: (staff: StaffAccount) => void;
  switchRole: (role: UserRole) => void;
  loginWithCredentials: (
    identifier: string,
    password: string
  ) => Promise<{ ok: boolean; staff?: StaffAccount; redirectPath?: string; message?: string }>;
  logoutStaff: () => void;
}

const mapDbRoleToUserRole = (dbRole: string): UserRole => {
  const r = (dbRole || "").toUpperCase();
  if (r === "ADMIN") return "ADMIN";
  if (r === "SALES" || r === "SALES_STAFF") return "SALES_STAFF";
  if (r === "KITCHEN" || r === "KITCHEN_STAFF") return "KITCHEN_STAFF";
  if (r === "DECORATOR") return "DECORATOR";
  return "ADMIN";
};

const mapDbRoleToBadge = (dbRole: string): "ADMIN" | "NV-BH" | "NV-BEP" | "NV-DECOR" => {
  const r = (dbRole || "").toUpperCase();
  if (r === "ADMIN") return "ADMIN";
  if (r === "SALES" || r === "SALES_STAFF") return "NV-BH";
  if (r === "KITCHEN" || r === "KITCHEN_STAFF") return "NV-BEP";
  return "NV-DECOR";
};

const syncStaffCookies = (staff: StaffAccount) => {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 24 * 7;
  document.cookie = `staff_role=${staff.role}; path=/; max-age=${maxAge}; SameSite=Lax;`;
  document.cookie = `cakeai_role=${staff.role}; path=/; max-age=${maxAge}; SameSite=Lax;`;
  document.cookie = `staff_token=${staff.token || `staff-token-${staff.id}`}; path=/; max-age=${maxAge}; SameSite=Lax;`;
  try {
    localStorage.setItem("staff_role", staff.role);
    localStorage.setItem("staff_id", staff.id);
    localStorage.setItem("staff_name", staff.fullName);
  } catch {}
};

const clearStaffCookies = () => {
  if (typeof document === "undefined") return;
  document.cookie = "staff_role=; path=/; max-age=0;";
  document.cookie = "cakeai_role=; path=/; max-age=0;";
  document.cookie = "staff_token=; path=/; max-age=0;";
  try {
    localStorage.removeItem("staff_role");
    localStorage.removeItem("staff_id");
    localStorage.removeItem("staff_name");
  } catch {}
};

export const useStaffAuthStore = create<StaffAuthState>()(
  persist(
    (set, get) => ({
      currentStaff: mockStaffAccounts[0],
      isAuthenticated: true,
      setCurrentStaff: (staff) => {
        syncStaffCookies(staff);
        set({ currentStaff: staff, isAuthenticated: true });
      },
      switchRole: (role) => {
        const current = get().currentStaff;
        if (current && current.role === role) {
          return;
        }
        const found = mockStaffAccounts.find((s) => s.role === role);
        if (found) {
          syncStaffCookies(found);
          set({ currentStaff: found, isAuthenticated: true });
        }
      },
      loginWithCredentials: async (identifier, password) => {
        try {
          const res = await fetch(`${API_BASE}/admin/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ identifier: identifier.trim(), password }),
          });
          const body = await res.json();
          if (!res.ok || body.status !== 1 || !body.data?.staff) {
            const errMsg =
              body?.detail ||
              body?.message ||
              "Invalid staff credentials. Please check your username/email and password.";
            return { ok: false, message: errMsg };
          }
          const s = body.data.staff;
          const mappedStaff: StaffAccount = {
            id: s.id,
            staffCode: s.staffCode || "STAFF-01",
            fullName: s.fullName,
            role: mapDbRoleToUserRole(s.role),
            roleCode: (s.roleBadge as "ADMIN" | "NV-BH" | "NV-BEP" | "NV-DECOR") || mapDbRoleToBadge(s.role),
            email: s.email,
            phone: s.phone || "",
            stationName: s.workstation || "Atelier Workstation",
            specialty: s.specialty || "",
            shiftHours: s.shiftHours || "08:00 – 17:00",
            isActive: s.status === "ACTIVE",
            redirectPath: s.redirectPath || "/admin/dashboard",
            token: body.data.token,
          };
          syncStaffCookies(mappedStaff);
          set({ currentStaff: mappedStaff, isAuthenticated: true });
          return {
            ok: true,
            staff: mappedStaff,
            redirectPath: mappedStaff.redirectPath,
            message: body.message,
          };
        } catch {
          return {
            ok: false,
            message: "Unable to connect to authentication server. Please verify backend is running.",
          };
        }
      },
      logoutStaff: () => {
        clearStaffCookies();
        set({ isAuthenticated: false });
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
