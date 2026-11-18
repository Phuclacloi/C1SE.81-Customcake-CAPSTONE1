"use client";

import { useState, useEffect, useCallback } from "react";
import { useLocaleStore } from "@/stores/useLocaleStore";
import en from "./en";
import vi from "./vi";
import type { ClientDictionary, ClientLocale } from "./types";

const DICTIONARIES: Record<ClientLocale, ClientDictionary> = { en, vi };

/**
 * Hydration-safe client translation hook.
 * Always renders "en" on SSR and initial mount so F5 reloads with persisted "vi"
 * never cause React hydration mismatch warnings.
 */
export function useClientTranslation() {
  const storeLocale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const locale: ClientLocale = mounted ? storeLocale : "en";
  const t: ClientDictionary = DICTIONARIES[locale] ?? en;

  const formatCategoryLabel = useCallback(
    (categoryName: string): string => {
      if (!categoryName) return "";
      const direct = t.categories[categoryName];
      if (direct) return direct;

      const lower = categoryName.trim().toLowerCase();
      const matchedKey = Object.keys(t.categories).find(
        (key) => key.toLowerCase() === lower
      );
      if (matchedKey) return t.categories[matchedKey];

      return categoryName;
    },
    [t]
  );

  return {
    locale,
    setLocale,
    t,
    formatCategoryLabel,
    mounted,
  };
}
