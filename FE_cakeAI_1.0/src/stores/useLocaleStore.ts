import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { ClientLocale } from "@/i18n/types";

interface LocaleState {
  locale: ClientLocale;
  setLocale: (locale: ClientLocale) => void;
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: "en",
      setLocale: (locale) => set({ locale }),
    }),
    {
      name: "customcakeai_client_locale",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
