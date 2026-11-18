import { Suspense, cache } from "react";
import type { Metadata } from "next";
import ClientLayout from "@/layouts/ClientLayout";
import CakeDetailView from "@/components/Client/Menu/CakeDetailView";
import {
  MENU_CAKES,
  mapDbCategoryToMainCategory,
} from "@/components/Client/Menu/menuData";
import { MenuCakeItem } from "@/components/Client/Menu/types";

export const dynamic = "force-dynamic";

interface PageProps {
  params: {
    id: string;
  };
}

function getServerApiBase(): string {
  const raw =
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
  return raw.replace("://localhost", "://127.0.0.1");
}

const getLiveCatalog = cache(async (): Promise<MenuCakeItem[]> => {
  try {
    const apiBase = getServerApiBase();
    const res = await fetch(`${apiBase}/client/catalog/cakes`, {
      cache: "no-store",
    });
    if (!res.ok) {
      return MENU_CAKES;
    }
    const json = await res.json();
    if (json.status === 1 && Array.isArray(json.data) && json.data.length > 0) {
      const liveCakes: MenuCakeItem[] = json.data
        .filter(
          (c: any) =>
            c.is_available &&
            c.cake_name !== "PHUC" &&
            c.cake_name !== "QA Artisanal Pistachio Royale"
        )
        .map((c: any) => {
          const matchedStatic = MENU_CAKES.find(
            (m) => m.name.toLowerCase() === String(c.cake_name).toLowerCase()
          );
          const isRte =
            (c.fulfillment_type ||
              c.fulfillmentType ||
              matchedStatic?.fulfillmentType ||
              "PRE_ORDER") === "READY_TO_EAT";
          const rawCategoryName = String(
            c.category_name || c.categoryLabel || ""
          ).trim();
          const resolvedMainCategory =
            matchedStatic && matchedStatic.mainCategory !== "All"
              ? matchedStatic.mainCategory === "Snacks & Beverages"
                ? "Snacks"
                : matchedStatic.mainCategory
              : mapDbCategoryToMainCategory(rawCategoryName, isRte);
          return {
            id: String(c.cake_id),
            name: String(c.cake_name),
            price: Number(c.base_price ?? 0),
            priceFormatted: `From ${Math.round(Number(c.base_price ?? 0)).toLocaleString("vi-VN")} VND`,
            size:
              matchedStatic?.size ||
              (isRte ? "Portion / Box" : "Size 16cm (4–6 servings)"),
            desc:
              c.description ||
              matchedStatic?.desc ||
              "Artisanal atelier recipe baked fresh daily with premium ingredients.",
            description:
              c.description ||
              matchedStatic?.desc ||
              "Artisanal atelier recipe baked fresh daily with premium ingredients.",
            flavor: c.flavor ? String(c.flavor) : "Artisanal Sponge & Chiffon",
            mainCategory: resolvedMainCategory,
            categoryLabel:
              resolvedMainCategory === "Snacks"
                ? "Artisan Snacks & Treats"
                : resolvedMainCategory,
            subCategory:
              matchedStatic?.subCategory ||
              (rawCategoryName ||
                (isRte ? "Artisan Showcase Delicacies" : "Celebration Cake")),
            sizes: matchedStatic?.sizes || ["16cm / 4–6 pax", "20cm / 8–10 pax"],
            img:
              c.image_url ||
              matchedStatic?.img ||
              "/images/cakes/vanilla_bean_fresh_cream.jpg",
            alt: String(c.cake_name),
            isBestseller: matchedStatic?.isBestseller || false,
            isNew: matchedStatic?.isNew || false,
            dailyStock:
              c.daily_stock !== undefined ? Number(c.daily_stock) : 0,
            fulfillmentType: isRte ? "READY_TO_EAT" : "PRE_ORDER",
            prepTimeMinutes: Number(c.prep_time_minutes || 30),
          };
        });

      return [
        ...liveCakes,
        ...MENU_CAKES.filter(
          (m) =>
            !liveCakes.some(
              (l) => l.name.toLowerCase() === m.name.toLowerCase()
            )
        ),
      ];
    }
  } catch (err) {
    console.warn("Server catalog fetch error in page.tsx:", err);
  }
  return MENU_CAKES;
});

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const catalog = await getLiveCatalog();
  const cake = catalog.find(
    (c) => c.id.toLowerCase() === params.id.toLowerCase()
  );
  const title = cake
    ? `${cake.name} — CustomCakeAI Atelier`
    : "Cake Details — CustomCakeAI";
  return {
    title,
    description:
      cake?.desc || "Handcrafted artisanal cake baked fresh daily in Da Nang.",
  };
}

export default async function CakeDetailPage({ params }: PageProps) {
  const catalog = await getLiveCatalog();
  const initialCake =
    catalog.find((c) => c.id.toLowerCase() === params.id.toLowerCase()) ||
    null;

  return (
    <ClientLayout>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#FFF8F4] flex items-center justify-center text-[#71594D] text-sm font-semibold">
            Loading Cake Details...
          </div>
        }
      >
        <CakeDetailView
          cakeId={params.id}
          initialCake={initialCake}
          initialCatalog={catalog}
        />
      </Suspense>
    </ClientLayout>
  );
}
