import { create } from "zustand";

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

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  customerType: "GUEST" | "MEMBER";

  // Auth actions
  login: (user: UserProfile) => void;
  loginAsMember: (customUser?: Partial<UserProfile>) => void;
  continueAsGuest: () => void;
  logout: () => void;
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

export const useAuthStore = create<AuthState>((set, get) => ({
  // Default: Start as Guest customer so visitors can experience seamless guest browsing & checkout
  user: null,
  isAuthenticated: false,
  customerType: "GUEST",

  login: (user) => {
    const fullUser: UserProfile = {
      ...MOCK_MEMBER_USER,
      ...user,
      savedAddresses: user.savedAddresses || MOCK_SAVED_ADDRESSES,
    };
    if (typeof document !== "undefined") {
      document.cookie = "cakeai_role=CUSTOMER; path=/;";
      document.cookie = "cakeai_token=mock-cust-token; path=/;";
    }
    set({
      user: fullUser,
      isAuthenticated: true,
      customerType: "MEMBER",
    });
  },

  loginAsMember: (customUser) => {
    const today = getTodayFormattedDate();
    const mergedUser: UserProfile = {
      ...MOCK_MEMBER_USER,
      memberSince: customUser?.memberSince || today,
      ...customUser,
      fixedAddress: customUser?.fixedAddress || DEFAULT_FIXED_ADDRESS,
      savedAddresses: customUser?.savedAddresses || MOCK_SAVED_ADDRESSES,
    };
    if (typeof document !== "undefined") {
      document.cookie = "cakeai_role=CUSTOMER; path=/;";
      document.cookie = "cakeai_token=mock-cust-token; path=/;";
    }
    set({
      user: mergedUser,
      isAuthenticated: true,
      customerType: "MEMBER",
    });
  },

  continueAsGuest: () => {
    if (typeof document !== "undefined") {
      document.cookie = "cakeai_role=; path=/; max-age=0;";
      document.cookie = "cakeai_token=; path=/; max-age=0;";
    }
    set({
      user: null,
      isAuthenticated: false,
      customerType: "GUEST",
    });
  },

  logout: () => {
    if (typeof document !== "undefined") {
      document.cookie = "cakeai_role=; path=/; max-age=0;";
      document.cookie = "cakeai_token=; path=/; max-age=0;";
    }
    set({
      user: null,
      isAuthenticated: false,
      customerType: "GUEST",
    });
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
  },
}));
