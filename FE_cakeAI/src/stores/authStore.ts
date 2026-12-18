import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useCartStore } from "./cartStore";

const resolveAccountOwnerKey = (
  u?: { id?: string | null; email?: string | null } | null
): string | null => {
  if (!u) return null;
  if (u.email && u.email.trim()) return u.email.trim().toLowerCase();
  if (u.id && String(u.id).trim()) return String(u.id).trim().toLowerCase();
  return null;
};

export interface SavedAddress {
  id: string;
  label: string; // e.g., "Home (Hai Chau)", "Office (Tran Phu)", "University (Duy Tan)"
  recipientName: string;
  phone: string;
  streetAddress: string;
  district: string;
  distanceKm: number;
  lat: number;
  lng: number;
  isDefault: boolean;
}

export interface FixedAddress {
  streetAddress: string;
  district: string;
  city: string;
  notes?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  memberSince: string;
  fixedAddress: FixedAddress;
  tier?: string;
  savedAddresses: SavedAddress[];
  authProvider?: "LOCAL" | "GOOGLE" | "LOCAL_GOOGLE";
}

export const DEFAULT_FIXED_ADDRESS: FixedAddress = {
  streetAddress: "",
  district: "Hai Chau District",
  city: "Da Nang City",
  notes: "",
};

export const MOCK_SAVED_ADDRESSES: SavedAddress[] = [];

export const getTodayFormattedDate = () => {
  return new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export const MOCK_MEMBER_USER: UserProfile = {
  id: "CUST-001",
  name: "Eleanor Vance",
  email: "eleanor.vance@example.com",
  phone: "0909322844",
  memberSince: getTodayFormattedDate(),
  fixedAddress: DEFAULT_FIXED_ADDRESS,
  savedAddresses: [],
  authProvider: "LOCAL",
};

/**
 * Synchronizes persistent cookies and localStorage across standard auth keys
 * (cakeai_token, client_token, access_token) with a 7-day lifetime.
 */
export const syncAuthCookies = (token: string | null) => {
  if (typeof document === "undefined") return;

  if (token && token.trim().length > 0) {
    const maxAge = 60 * 60 * 24 * 7; // 7 days in seconds
    document.cookie = `cakeai_token=${token}; path=/; max-age=${maxAge}; SameSite=Lax;`;
    document.cookie = `client_token=${token}; path=/; max-age=${maxAge}; SameSite=Lax;`;
    document.cookie = `cakeai_role=CUSTOMER; path=/; max-age=${maxAge}; SameSite=Lax;`;

    try {
      localStorage.setItem("cakeai_token", token);
      localStorage.setItem("access_token", token);
      localStorage.setItem("accessToken", token);
    } catch (_) {}
  } else {
    document.cookie = "cakeai_token=; path=/; max-age=0; SameSite=Lax;";
    document.cookie = "client_token=; path=/; max-age=0; SameSite=Lax;";
    document.cookie = "cakeai_role=; path=/; max-age=0; SameSite=Lax;";

    try {
      localStorage.removeItem("cakeai_token");
      localStorage.removeItem("access_token");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("auth_token");
    } catch (_) {}
  }
};

interface AuthState {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  customerType: "GUEST" | "MEMBER";
  hasHydrated: boolean;

  // Auth actions
  login: (user: UserProfile, token?: string) => void;
  loginAsMember: (customUser?: Partial<UserProfile>, token?: string) => void;
  continueAsGuest: () => void;
  logout: () => void;
  restoreSession: (token: string, user: UserProfile) => void;
  setToken: (token: string) => void;
  setHasHydrated: (hydrated: boolean) => void;
  checkAndSyncSession: () => Promise<void>;
  updateProfile: (updatedData: {
    name?: string;
    phone?: string;
    fixedAddress?: Partial<FixedAddress>;
  }) => void;

  // Address management
  addSavedAddress: (address: Omit<SavedAddress, "id">) => void;
  updateSavedAddress: (id: string, address: Partial<SavedAddress>) => void;
  deleteSavedAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      customerType: "GUEST",
      hasHydrated: false,

      setHasHydrated: (hydrated: boolean) => {
        set({ hasHydrated: hydrated });
      },

      login: (user, token) => {
        const effectiveToken =
          token ||
          get().token ||
          (typeof window !== "undefined"
            ? localStorage.getItem("cakeai_token") || localStorage.getItem("access_token")
            : null) ||
          "mock-cust-token";

        const fullUser: UserProfile = {
          ...MOCK_MEMBER_USER,
          ...user,
          savedAddresses: user.savedAddresses || MOCK_SAVED_ADDRESSES,
        };

        syncAuthCookies(effectiveToken);
        useCartStore.getState().syncAccountOwner(resolveAccountOwnerKey(fullUser));
        set({
          user: fullUser,
          token: effectiveToken,
          isAuthenticated: true,
          customerType: "MEMBER",
        });
      },

      loginAsMember: (customUser, token) => {
        const today = getTodayFormattedDate();
        const effectiveToken =
          token ||
          get().token ||
          (typeof window !== "undefined"
            ? localStorage.getItem("cakeai_token") || localStorage.getItem("access_token")
            : null) ||
          "mock-cust-token";

        const mergedUser: UserProfile = {
          ...MOCK_MEMBER_USER,
          memberSince: customUser?.memberSince || today,
          ...customUser,
          fixedAddress: customUser?.fixedAddress || DEFAULT_FIXED_ADDRESS,
          savedAddresses: customUser?.savedAddresses || MOCK_SAVED_ADDRESSES,
        };

        syncAuthCookies(effectiveToken);
        useCartStore.getState().syncAccountOwner(resolveAccountOwnerKey(mergedUser));
        set({
          user: mergedUser,
          token: effectiveToken,
          isAuthenticated: true,
          customerType: "MEMBER",
        });
      },

      restoreSession: (token, user) => {
        syncAuthCookies(token);
        useCartStore.getState().syncAccountOwner(resolveAccountOwnerKey(user));
        set({
          user,
          token,
          isAuthenticated: true,
          customerType: "MEMBER",
        });
      },

      setToken: (token) => {
        syncAuthCookies(token);
        set({ token, isAuthenticated: true });
      },

      continueAsGuest: () => {
        syncAuthCookies(null);
        useCartStore.getState().resetForAccountSwitch(null);
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          customerType: "GUEST",
        });
      },

      logout: () => {
        syncAuthCookies(null);
        useCartStore.getState().resetForAccountSwitch(null);
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          customerType: "GUEST",
        });
      },

      checkAndSyncSession: async () => {
        const currentToken =
          get().token ||
          (typeof window !== "undefined"
            ? localStorage.getItem("cakeai_token") || localStorage.getItem("access_token")
            : null);

        if (!currentToken) return;

        // Ensure cookies match localStorage
        syncAuthCookies(currentToken);

        try {
          const apiBase =
            process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
          const res = await fetch(`${apiBase}/client/auth/profile`, {
            headers: {
              Authorization: `Bearer ${currentToken}`,
            },
          });

          if (res.ok) {
            const json = await res.json();
            if (json.status === 1 && json.data) {
              const u = json.data;
              const prevUser = get().user;
              const incomingId = String(u.user_id || u.sub || "");
              const incomingEmail = String(u.email || "").trim().toLowerCase();
              const isSameUser = Boolean(
                prevUser &&
                  ((incomingEmail &&
                    prevUser.email &&
                    prevUser.email.trim().toLowerCase() === incomingEmail) ||
                    (incomingId && String(prevUser.id) === incomingId))
              );
              const safePrevUser = isSameUser ? prevUser : null;
              const rawAddrs = u.addresses || u.saved_addresses || u.savedAddresses || [];
              const parsedAddrs: SavedAddress[] = rawAddrs.map((a: any) => ({
                id: String(a.id || a.customer_address_id),
                label: a.label || `${a.district || "Da Nang"} Address`,
                recipientName: u.full_name || safePrevUser?.name || "Customer Member",
                phone: u.phone || safePrevUser?.phone || "",
                streetAddress: a.street_address || a.streetAddress || "",
                district: a.district || "Hai Chau District",
                distanceKm: Number(a.distance_km ?? a.distanceKm ?? 2.0),
                lat: 16.0396,
                lng: 108.2178,
                isDefault: Boolean(a.is_default ?? a.isDefault),
              }));
              const hasServerAddresses = Array.isArray(u.addresses) || Array.isArray(u.saved_addresses) || Array.isArray(u.savedAddresses);
              const defaultAddr = parsedAddrs.find((a) => a.isDefault) || parsedAddrs[0];
              const fixedAddr = defaultAddr
                ? {
                    streetAddress: defaultAddr.streetAddress,
                    district: defaultAddr.district,
                    city: "Da Nang City",
                    notes: "",
                  }
                : hasServerAddresses
                ? DEFAULT_FIXED_ADDRESS
                : safePrevUser?.fixedAddress || DEFAULT_FIXED_ADDRESS;

              const nextUser: UserProfile = {
                ...MOCK_MEMBER_USER,
                ...(safePrevUser || {}),
                id: incomingId || safePrevUser?.id || "d4fdb95b-7349-4432-9113-aaec6665f72e",
                name: u.full_name || safePrevUser?.name || "Customer Member",
                email: u.email || safePrevUser?.email || "customer@customcake.vn",
                phone: u.phone || safePrevUser?.phone || "",
                authProvider: u.auth_provider || safePrevUser?.authProvider || "LOCAL",
                savedAddresses: hasServerAddresses
                  ? parsedAddrs
                  : parsedAddrs.length > 0
                  ? parsedAddrs
                  : safePrevUser?.savedAddresses || [],
                fixedAddress: fixedAddr,
              };

              useCartStore.getState().syncAccountOwner(resolveAccountOwnerKey(nextUser));

              set({
                token: currentToken,
                isAuthenticated: true,
                customerType: "MEMBER",
                user: nextUser,
              });
            }
          }
          // Do NOT aggressively call get().logout() on 401:
          // Keep cached client session so the user is never repeatedly forced to sign in again after using features
        } catch {
          // If backend is temporarily offline, retain local cached session so user is never abruptly logged out
        }
      },

      updateProfile: (updatedData) => {
        const user = get().user;
        if (!user) return;
        const currentFixed = user.fixedAddress || DEFAULT_FIXED_ADDRESS;
        const updatedFixed: FixedAddress = {
          ...currentFixed,
          ...(updatedData.fixedAddress || {}),
        };

        let updatedSaved = [...user.savedAddresses];
        const defaultIdx = updatedSaved.findIndex((a) => a.isDefault);
        const extra = updatedData as { lat?: number; lng?: number; distanceKm?: number };
        if (defaultIdx >= 0 && updatedData.fixedAddress?.streetAddress) {
          updatedSaved[defaultIdx] = {
            ...updatedSaved[defaultIdx],
            streetAddress: updatedFixed.streetAddress,
            district: updatedFixed.district,
            lat: extra.lat ?? updatedSaved[defaultIdx].lat,
            lng: extra.lng ?? updatedSaved[defaultIdx].lng,
            distanceKm: extra.distanceKm ?? updatedSaved[defaultIdx].distanceKm,
          };
        }

        const updatedUser: UserProfile = {
          ...user,
          name: updatedData.name !== undefined ? updatedData.name : user.name,
          phone: updatedData.phone !== undefined ? updatedData.phone : user.phone,
          fixedAddress: updatedFixed,
          savedAddresses: updatedSaved,
        };
        set({ user: updatedUser });
      },

      addSavedAddress: (address) => {
        const user = get().user;
        if (!user) return;
        const newId = `addr-${Date.now()}`;
        const newAddr: SavedAddress = {
          ...address,
          id: newId,
        };
        const updated = [...user.savedAddresses, newAddr];
        set({
          user: {
            ...user,
            savedAddresses: updated,
          },
        });

        // Asynchronously persist to PostgreSQL customer_addresses
        const currentToken =
          get().token ||
          (typeof window !== "undefined"
            ? localStorage.getItem("cakeai_token") || localStorage.getItem("access_token")
            : null);
        if (currentToken) {
          const apiBase =
            process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
          fetch(`${apiBase}/client/addresses`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${currentToken}`,
            },
            body: JSON.stringify({
              district: address.district,
              street_address: address.streetAddress,
              distance_km: address.distanceKm,
              is_default: Boolean(address.isDefault),
            }),
          })
            .then((r) => r.json())
            .then((res) => {
              if (res.status === 1 && res.data?.id) {
                const persistedId = String(res.data.id);
                const currentUser = get().user;
                if (currentUser) {
                  set({
                    user: {
                      ...currentUser,
                      savedAddresses: currentUser.savedAddresses.map((a) =>
                        a.id === newId ? { ...a, id: persistedId } : a
                      ),
                    },
                  });
                }
              }
            })
            .catch(() => {});
        }
      },

      updateSavedAddress: (id, updatedFields) => {
        const user = get().user;
        if (!user) return;
        const updated = user.savedAddresses.map((a) =>
          a.id === id ? { ...a, ...updatedFields } : a
        );
        set({
          user: {
            ...user,
            savedAddresses: updated,
          },
        });

        const currentToken =
          get().token ||
          (typeof window !== "undefined"
            ? localStorage.getItem("cakeai_token") || localStorage.getItem("access_token")
            : null);
        if (currentToken && !id.startsWith("addr-")) {
          const apiBase =
            process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
          const body: any = {};
          if (updatedFields.district !== undefined) body.district = updatedFields.district;
          if (updatedFields.streetAddress !== undefined) body.street_address = updatedFields.streetAddress;
          if (updatedFields.distanceKm !== undefined) body.distance_km = updatedFields.distanceKm;
          if (updatedFields.isDefault !== undefined) body.is_default = updatedFields.isDefault;

          fetch(`${apiBase}/client/addresses/${id}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${currentToken}`,
            },
            body: JSON.stringify(body),
          }).catch(() => {});
        }
      },

      deleteSavedAddress: (id) => {
        const user = get().user;
        if (!user) return;
        const updated = user.savedAddresses.filter((a) => a.id !== id);
        set({
          user: {
            ...user,
            savedAddresses: updated,
          },
        });

        const currentToken =
          get().token ||
          (typeof window !== "undefined"
            ? localStorage.getItem("cakeai_token") || localStorage.getItem("access_token")
            : null);
        if (currentToken && !id.startsWith("addr-")) {
          const apiBase =
            process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
          fetch(`${apiBase}/client/addresses/${id}`, {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${currentToken}`,
            },
          }).catch(() => {});
        }
      },

      setDefaultAddress: (id) => {
        const user = get().user;
        if (!user) return;
        const updated = user.savedAddresses.map((a) => ({
          ...a,
          isDefault: a.id === id,
        }));
        set({
          user: {
            ...user,
            savedAddresses: updated,
          },
        });

        const currentToken =
          get().token ||
          (typeof window !== "undefined"
            ? localStorage.getItem("cakeai_token") || localStorage.getItem("access_token")
            : null);
        if (currentToken && !id.startsWith("addr-")) {
          const apiBase =
            process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
          fetch(`${apiBase}/client/addresses/${id}/default`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${currentToken}`,
            },
          }).catch(() => {});
        }
      },
    }),
    {
      name: "customcakeai_customer_auth_v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
        customerType: state.customerType,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setHasHydrated(true);
          if (state.token && state.isAuthenticated) {
            syncAuthCookies(state.token);
          }
        }
      },
    }
  )
);
