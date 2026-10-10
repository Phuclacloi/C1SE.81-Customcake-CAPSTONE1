import { create } from "zustand";

export interface SavedAddress {
  id: string;
  label: string; // e.g., "Home (Hải Châu)", "Office (Trần Phú)", "University (Duy Tân)"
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
}

export const DEFAULT_FIXED_ADDRESS: FixedAddress = {
  streetAddress: "Tòa nhà G trường đại học Duy Tân, Hoàng Minh Thảo, Hòa Khánh Nam",
  district: "Liên Chiểu District",
  city: "Đà Nẵng",
  notes: "Tòa nhà G phòng Lab CNTT, giao trong giờ hành chính",
};

export const MOCK_SAVED_ADDRESSES: SavedAddress[] = [
  {
    id: "addr-dtu",
    label: "Duy Tan University (Tòa nhà G)",
    recipientName: "Thạch Hoài Trang",
    phone: "0774568612",
    streetAddress: "Tòa nhà G trường đại học Duy Tân, Hoàng Minh Thảo, Hòa Khánh Nam, Liên Chiểu, Đà Nẵng",
    district: "Liên Chiểu District, Da Nang City",
    distanceKm: 9.1,
    lat: 16.0602,
    lng: 108.1565,
    isDefault: true,
  },
  {
    id: "addr-1",
    label: "Nhà riêng (Hàn Thuyên)",
    recipientName: "Thạch Hoài Trang",
    phone: "0774568612",
    streetAddress: "228 Hàn Thuyên, Hòa Cường Bắc, Hải Châu, Đà Nẵng",
    district: "Hải Châu District, Da Nang City",
    distanceKm: 2.1,
    lat: 16.0396,
    lng: 108.2178,
    isDefault: false,
  },
  {
    id: "addr-2",
    label: "Văn phòng (Bạch Đằng)",
    recipientName: "Thạch Hoài Trang",
    phone: "0774568612",
    streetAddress: "45 Bạch Đằng, Thạch Thang, Hải Châu, Đà Nẵng",
    district: "Hải Châu District, Da Nang City",
    distanceKm: 2.1,
    lat: 16.0715,
    lng: 108.2241,
    isDefault: false,
  },
  {
    id: "addr-3",
    label: "Cơ sở Trần Phú",
    recipientName: "Thạch Hoài Trang",
    phone: "0774568612",
    streetAddress: "123 Trần Phú, Hải Châu 1, Hải Châu, Đà Nẵng",
    district: "Hải Châu District, Da Nang City",
    distanceKm: 1.6,
    lat: 16.0682,
    lng: 108.2235,
    isDefault: false,
  },
];

export const getTodayFormattedDate = () => {
  return new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export const MOCK_MEMBER_USER: UserProfile = {
  id: "CUST-001",
  name: "Thạch Hoài Trang",
  email: "thachtrang@example.com",
  phone: "0774568612",
  memberSince: getTodayFormattedDate(),
  fixedAddress: DEFAULT_FIXED_ADDRESS,
  savedAddresses: MOCK_SAVED_ADDRESSES,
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
