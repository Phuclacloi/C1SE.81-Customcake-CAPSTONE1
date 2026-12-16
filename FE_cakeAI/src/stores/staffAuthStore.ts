import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { StaffAccount, UserRole } from "@/types/staff";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000/api/v1";

interface StaffAuthState {
  currentStaff: StaffAccount | null;
  isAuthenticated: boolean;
  setCurrentStaff: (staff: StaffAccount | null) => void;
  switchRole: (role: UserRole) => void;
  loginWithCredentials: (
    identifier: string,
    password: string
  ) => Promise<{ ok: boolean; staff?: StaffAccount; redirectPath?: string; message?: string }>;
  logoutStaff: () => void;
}

export const mapDbRoleToUserRole = (dbRole: string): UserRole => {
  const r = (dbRole || "").toUpperCase();
  if (r === "ADMIN") return "ADMIN";
  if (r === "SALES" || r === "SALES_STAFF") return "SALES_STAFF";
  if (r === "KITCHEN" || r === "KITCHEN_STAFF") return "KITCHEN_STAFF";
  if (r === "DECORATOR") return "DECORATOR";
  return "ADMIN";
};

export const mapDbRoleToBadge = (dbRole: string): "ADMIN" | "NV-BH" | "NV-BEP" | "NV-DECOR" => {
  const r = (dbRole || "").toUpperCase();
  if (r === "ADMIN") return "ADMIN";
  if (r === "SALES" || r === "SALES_STAFF") return "NV-BH";
  if (r === "KITCHEN" || r === "KITCHEN_STAFF") return "NV-BEP";
  return "NV-DECOR";
};

export const getStaffHomeByRole = (role?: string | null): string => {
  const r = (role || "").toUpperCase();
  if (r === "ADMIN") return "/admin/dashboard";
  if (r === "SALES" || r === "SALES_STAFF") return "/sales/dashboard";
  if (r === "KITCHEN" || r === "KITCHEN_STAFF") return "/kitchen/board";
  if (r === "DECORATOR") return "/decorator/board";
  return "/staff/login";
};

const isRealJwtToken = (token?: string | null): token is string => {
  if (!token || typeof token !== "string") return false;
  const trimmed = token.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith("mock-") ||
    trimmed.startsWith("staff-token-") ||
    trimmed.startsWith("dev-") ||
    trimmed.startsWith("token-")
  ) {
    return false;
  }
  const parts = trimmed.split(".");
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (typeof payload?.exp === "number" && payload.exp * 1000 <= Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

export const verifyStaffSessionWithServer = async (role: string): Promise<boolean> => {
  const token = getStaffAuthToken();
  if (!token) return false;
  const r = (role || "").toUpperCase();
  const probePath =
    r === "ADMIN"
      ? "/admin/pricing"
      : r === "SALES_STAFF" || r === "SALES"
      ? "/sales/dashboard/overview"
      : r === "KITCHEN_STAFF" || r === "KITCHEN"
      ? "/kitchen/board/tasks"
      : "/decorator/board/tasks";
  try {
    const res = await fetch(`${API_BASE}${probePath}`, {
      method: "GET",
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      useStaffAuthStore.getState().logoutStaff();
      return false;
    }
    return true;
  } catch {
    // Transient network error: keep local session rather than force-logging out offline
    return true;
  }
};

export const getStaffAuthToken = (): string => {
  if (typeof window === "undefined") return "";
  try {
    const candidates = [
      localStorage.getItem("staff_access_token"),
      localStorage.getItem("staff_token"),
      localStorage.getItem("staffToken"),
      sessionStorage.getItem("staff_access_token"),
    ];
    for (const c of candidates) {
      if (isRealJwtToken(c)) return c.trim();
    }
    const rawStore = localStorage.getItem("customcakeai_staff_auth_v1");
    if (rawStore) {
      const parsed = JSON.parse(rawStore);
      const storeTok = parsed?.state?.currentStaff?.token;
      if (isRealJwtToken(storeTok)) return storeTok.trim();
    }
    const cookieMatch = document.cookie.match(/(?:^|;\s*)staff_token=([^;]+)/);
    if (cookieMatch && isRealJwtToken(decodeURIComponent(cookieMatch[1]))) {
      return decodeURIComponent(cookieMatch[1]).trim();
    }
  } catch {}
  return "";
};

export const getStaffAuthHeaders = (
  extra: Record<string, string> = {}
): Record<string, string> => {
  const token = getStaffAuthToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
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
    localStorage.removeItem("staff_access_token");
    localStorage.removeItem("staff_token");
    localStorage.removeItem("staffToken");
    sessionStorage.removeItem("staff_access_token");
  } catch {}
};

const syncStaffCookies = (staff: StaffAccount | null) => {
  if (typeof document === "undefined") return;
  if (!staff || !isRealJwtToken(staff.token)) {
    clearStaffCookies();
    return;
  }
  const maxAge = 60 * 60 * 24 * 7;
  const cleanToken = staff.token.trim();
  document.cookie = `staff_role=${staff.role}; path=/; max-age=${maxAge}; SameSite=Lax;`;
  document.cookie = `cakeai_role=${staff.role}; path=/; max-age=${maxAge}; SameSite=Lax;`;
  document.cookie = `staff_token=${cleanToken}; path=/; max-age=${maxAge}; SameSite=Lax;`;
  try {
    localStorage.setItem("staff_role", staff.role);
    localStorage.setItem("staff_id", staff.id);
    localStorage.setItem("staff_name", staff.fullName);
    localStorage.setItem("staff_access_token", cleanToken);
    localStorage.setItem("staff_token", cleanToken);
    localStorage.setItem("staffToken", cleanToken);
  } catch {}
};

export const useStaffAuthStore = create<StaffAuthState>()(
  persist(
    (set, get) => ({
      currentStaff: null,
      isAuthenticated: false,
      setCurrentStaff: (staff) => {
        if (!staff || !isRealJwtToken(staff.token)) {
          clearStaffCookies();
          set({ currentStaff: null, isAuthenticated: false });
          return;
        }
        syncStaffCookies(staff);
        set({ currentStaff: staff, isAuthenticated: true });
      },
      switchRole: (role) => {
        const current = get().currentStaff;
        if (current && current.role === role && isRealJwtToken(current.token)) {
          syncStaffCookies(current);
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
          const token = String(body.data.token || body.data.access_token || s.token || "").trim();
          const mappedStaff: StaffAccount = {
            id: s.id,
            staffCode: s.staffCode || "STAFF-01",
            fullName: s.fullName,
            role: mapDbRoleToUserRole(s.role),
            roleCode:
              (s.roleBadge as "ADMIN" | "NV-BH" | "NV-BEP" | "NV-DECOR") ||
              mapDbRoleToBadge(s.role),
            email: s.email,
            phone: s.phone || "",
            stationName: String(s.workstation || "Atelier Workstation").replace(/\s*\?\s*/g, " • "),
            specialty: s.specialty || "",
            isActive: s.status === "ACTIVE",
            redirectPath: s.redirectPath || getStaffHomeByRole(s.role),
            token,
          };
          syncStaffCookies(mappedStaff);
          set({ currentStaff: mappedStaff, isAuthenticated: isRealJwtToken(token) });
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
        set({ currentStaff: null, isAuthenticated: false });
        try {
          localStorage.removeItem("customcakeai_staff_auth_v1");
        } catch {}
      },
    }),
    {
      name: "customcakeai_staff_auth_v1",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.currentStaff && isRealJwtToken(state.currentStaff.token)) {
          syncStaffCookies(state.currentStaff);
        } else {
          clearStaffCookies();
          if (state) {
            state.currentStaff = null;
            state.isAuthenticated = false;
          }
        }
      },
    }
  )
);
