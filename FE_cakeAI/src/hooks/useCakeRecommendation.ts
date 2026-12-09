import { useState, useEffect, useMemo, useCallback } from "react";
import { MainCategoryType, MenuCakeItem } from "@/components/Client/Menu/types";
import { mapDbCategoryToMainCategory } from "@/components/Client/Menu/menuData";

export interface BackendRecommendationItem {
  cake_id: string;
  name: string;
  flavor?: string | null;
  description?: string | null;
  image?: string | null;
  price: number;
  category?: string | null;
  fulfillment_type?: string | null;
  daily_stock?: number | null;
  score?: number;
  reason?: string | null;
}

export interface RecommendedCakeItem extends MenuCakeItem {
  score: number;
  reason: string;
}

interface RecommendationApiResponse {
  status?: number;
  data?: {
    items?: BackendRecommendationItem[];
    reason?: string | null;
  };
  message?: string;
}

const DEFAULT_FALLBACK_IMAGE = "/images/cakes/vanilla_bean_fresh_cream.jpg";
const VALID_CATEGORIES = new Set<MainCategoryType>([
  "All",
  "Birthday Cakes",
  "Wedding Cakes",
  "Anniversary Cakes",
  "Snacks",
  "Snacks & Beverages",
]);

function normalizeCategory(
  category: string | null | undefined,
  isReadyToEat: boolean,
  fallback?: MainCategoryType
): MainCategoryType {
  if (category && VALID_CATEGORIES.has(category as MainCategoryType)) {
    return category as MainCategoryType;
  }
  if (fallback && fallback !== "All") return fallback;
  return mapDbCategoryToMainCategory(category, isReadyToEat);
}

function mapBackendRecommendations(
  rawItems: BackendRecommendationItem[],
  allCakes: MenuCakeItem[] = []
): RecommendedCakeItem[] {
  if (!rawItems.length) return [];

  return rawItems.map((item) => {
    const id = String(item.cake_id);
    const matched = allCakes.find(
      (c) =>
        c.id.toLowerCase() === id.toLowerCase() ||
        c.name.toLowerCase() === item.name.toLowerCase()
    );
    const fulfillmentRaw =
      item.fulfillment_type || matched?.fulfillmentType || "PRE_ORDER";
    const isReadyToEat = fulfillmentRaw === "READY_TO_EAT";
    const numericPrice = Number(item.price ?? matched?.price ?? 0);
    const dailyStock =
      item.daily_stock !== undefined && item.daily_stock !== null
        ? Number(item.daily_stock)
        : matched?.dailyStock ?? 0;

    return {
      id,
      name: item.name,
      price: numericPrice,
      priceFormatted:
        numericPrice > 0
          ? `From ${Math.round(numericPrice).toLocaleString("vi-VN")} VND`
          : matched?.priceFormatted || "Price on request",
      size:
        matched?.size ||
        (isReadyToEat ? "Portion / Box" : "Size 16cm (4–6 servings)"),
      desc:
        item.description ||
        matched?.desc ||
        "Artisanal atelier recipe baked fresh daily with premium ingredients.",
      description:
        item.description ||
        matched?.desc ||
        "Artisanal atelier recipe baked fresh daily with premium ingredients.",
      flavor: item.flavor ? String(item.flavor) : "Artisanal Sponge & Chiffon",
      mainCategory: normalizeCategory(
        item.category,
        isReadyToEat,
        matched?.mainCategory
      ),
      rawCategoryName: item.category
        ? String(item.category)
        : matched?.rawCategoryName,
      categoryLabel:
        normalizeCategory(
          item.category,
          isReadyToEat,
          matched?.mainCategory
        ) === "Snacks"
          ? "Artisan Snacks & Treats"
          : String(
              normalizeCategory(
                item.category,
                isReadyToEat,
                matched?.mainCategory
              )
            ),
      subCategory:
        matched?.subCategory ||
        (item.category
          ? String(item.category)
          : isReadyToEat
            ? "Artisan Showcase Delicacies"
            : "Celebration Cake"),
      sizes: matched?.sizes || ["16cm / 4–6 pax", "20cm / 8–10 pax"],
      img: item.image || matched?.img || DEFAULT_FALLBACK_IMAGE,
      alt: matched?.alt || item.name,
      isBestseller: matched?.isBestseller ?? false,
      isNew: matched?.isNew ?? false,
      dailyStock,
      fulfillmentType: isReadyToEat ? "READY_TO_EAT" : "PRE_ORDER",
      prepTimeMinutes: matched?.prepTimeMinutes ?? 30,
      score: Number(item.score ?? 0),
      reason: (item.reason || "").trim(),
    };
  });
}

/**
 * Fetches cake recommendations from the backend hybrid CLIP + pgvector recommender.
 * Supports cake-to-cake recommendations (`cakeId`), debounced search (`q`, 250ms),
 * and cold-start popular picks when neither is active.
 */
export function useCakeRecommendation(
  allCakes: MenuCakeItem[] = [],
  searchQuery?: string,
  initialCakeId?: string | null
) {
  const [selectedCakeId, setSelectedCakeId] = useState<string | null>(
    initialCakeId ?? null
  );
  const [rawItems, setRawItems] = useState<BackendRecommendationItem[]>([]);
  const [apiReason, setApiReason] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Keep selectedCakeId in sync when initialCakeId changes via CSR navigation
  useEffect(() => {
    if (initialCakeId !== undefined) {
      setSelectedCakeId(initialCakeId ?? null);
    }
  }, [initialCakeId]);

  const selectCake = useCallback((id: string | null) => {
    setSelectedCakeId(id);
  }, []);

  const trimmedQuery = (searchQuery ?? "").trim();
  const effectiveQuery = trimmedQuery.length >= 2 ? trimmedQuery : "";

  useEffect(() => {
    const apiBase =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

    const endpoint =
      effectiveQuery.length >= 2
        ? `${apiBase}/client/catalog/recommendations?q=${encodeURIComponent(effectiveQuery)}&limit=5`
        : selectedCakeId
          ? `${apiBase}/client/catalog/cakes/${encodeURIComponent(selectedCakeId)}/recommendations?limit=5`
          : `${apiBase}/client/catalog/recommendations?q=&limit=5`;

    const controller = new AbortController();
    const debounceMs = effectiveQuery.length >= 2 ? 250 : 0;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);

      try {
        let res = await fetch(endpoint, {
          method: "GET",
          signal: controller.signal,
          cache: "no-store",
        });

        // Graceful fallback to cold-start picks if cakeId is a static-only fallback ID
        if (res.status === 404 && selectedCakeId && effectiveQuery.length < 2) {
          res = await fetch(
            `${apiBase}/client/catalog/recommendations?q=&limit=5`,
            {
              method: "GET",
              signal: controller.signal,
              cache: "no-store",
            }
          );
        }

        if (!res.ok) {
          throw new Error(`Recommendation request failed (${res.status})`);
        }

        const json: RecommendationApiResponse = await res.json();
        if (json.status === 1 && Array.isArray(json.data?.items)) {
          setRawItems(json.data.items);
          setApiReason(
            json.data.reason ?? json.data.items[0]?.reason ?? null
          );
        } else {
          setRawItems([]);
          setApiReason(null);
          if (json.message) {
            setError(json.message);
          }
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load cake recommendations";
        setError(message);
        setRawItems([]);
        setApiReason(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [effectiveQuery, selectedCakeId]);

  const recommendations = useMemo<RecommendedCakeItem[]>(
    () => mapBackendRecommendations(rawItems, allCakes),
    [rawItems, allCakes]
  );

  const activeReason =
    apiReason || recommendations[0]?.reason || null;

  return {
    recommendations,
    loading,
    error,
    activeReason,
    selectedCakeId,
    selectCake,
  };
}

/**
 * Fetches Top-5 catalog cake recommendations matching an AI Studio generated
 * concept image via real CLIP Vision + pgvector cosine kNN.
 */
export function useStudioImageRecommendation(
  imageUrl?: string | null,
  queryText?: string | null,
  enabled: boolean = true,
  allCakes: MenuCakeItem[] = []
) {
  const [rawItems, setRawItems] = useState<BackendRecommendationItem[]>([]);
  const [apiReason, setApiReason] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const cleanedImg = (imageUrl || "").trim();
  const cleanedQuery = (queryText || "").trim().slice(0, 280);

  useEffect(() => {
    if (!enabled || !cleanedImg) {
      return;
    }

    const apiBase =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
    const controller = new AbortController();

    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${apiBase}/client/catalog/recommendations/by-image`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_url: cleanedImg,
            query_text: cleanedQuery,
            limit: 5,
          }),
          signal: controller.signal,
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error(`Recommendation request failed (${res.status})`);
        }

        const json: RecommendationApiResponse = await res.json();
        if (json.status === 1 && Array.isArray(json.data?.items)) {
          setRawItems(json.data.items);
          setApiReason(
            json.data.reason ?? json.data.items[0]?.reason ?? null
          );
        } else {
          setRawItems([]);
          setApiReason(null);
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load visual cake recommendations";
        setError(message);
        setRawItems([]);
        setApiReason(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    run();
    return () => controller.abort();
  }, [enabled, cleanedImg, cleanedQuery]);

  const recommendations = useMemo<RecommendedCakeItem[]>(
    () => mapBackendRecommendations(rawItems, allCakes),
    [rawItems, allCakes]
  );

  const activeReason = apiReason || recommendations[0]?.reason || null;

  return {
    recommendations,
    loading,
    error,
    activeReason,
  };
}
