import { Suspense } from "react";
import type { Metadata } from "next";
import ClientLayout from "@/layouts/ClientLayout";
import CakeDetailView from "@/components/Client/Menu/CakeDetailView";
import { MENU_CAKES } from "@/components/Client/Menu/menuData";
import { MenuCakeItem } from "@/components/Client/Menu/types";

export const dynamic = "force-dynamic";

interface PageProps {
  params: {
    id: string;
  };
}

async function getLiveCatalog(): Promise<MenuCakeItem[]> {
  try {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
    const res = await fetch(`${apiBase}/client/catalog/cakes`, { cache: "no-store" });
    const json = await res.json();
    if (json.status === 1 && Array.isArray(json.data) && json.data.length > 0) {
      const liveCakes: MenuCakeItem[] = json.data
        .filter((c: any) => c.is_available && c.cake_name !== "PHUC" && c.cake_name !== "QA Artisanal Pistachio Royale")
        .map((c: any) => {
          const matchedStatic = MENU_CAKES.find(
            (m) => m.name.toLowerCase() === c.cake_name.toLowerCase()
          );
          const isRte = ((c.fulfillment_type || c.fulfillmentType || matchedStatic?.fulfillmentType || "PRE_ORDER") === "READY_TO_EAT");
          return {
            id: c.cake_id,
            name: c.cake_name,
            price: c.base_price,
            priceFormatted: `From ${Math.round(c.base_price).toLocaleString("vi-VN")} VND`,
            size: matchedStatic?.size || (isRte ? "Portion / Box" : "Size 16cm (4–6 servings)"),
            desc: matchedStatic?.desc || "Artisanal atelier recipe baked fresh daily with premium ingredients.",
            mainCategory: matchedStatic?.mainCategory || (isRte ? "Snacks" : "Birthday Cakes"),
            subCategory: matchedStatic?.subCategory || (isRte ? "Artisan Showcase Delicacies" : "Celebration Cake"),
            sizes: matchedStatic?.sizes || ["16cm / 4–6 pax", "20cm / 8–10 pax"],
            img: c.image_url || matchedStatic?.img || "/images/cakes/vanilla_bean_fresh_cream.jpg",
            alt: c.cake_name,
            isBestseller: matchedStatic?.isBestseller || false,
            isNew: matchedStatic?.isNew || false,
            dailyStock: c.daily_stock !== undefined ? Number(c.daily_stock) : 0,
            fulfillmentType: isRte ? "READY_TO_EAT" : "PRE_ORDER",
            prepTimeMinutes: Number(c.prep_time_minutes || 30),
          };
        });

      return [
        ...liveCakes,
        ...MENU_CAKES.filter(
          (m) => !liveCakes.some((l) => l.name.toLowerCase() === m.name.toLowerCase())
        ),
      ];
    }
  } catch (err) {
    console.warn("Server catalog fetch error in page.tsx:", err);
  }
  return MENU_CAKES;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const catalog = await getLiveCatalog();
  const cake = catalog.find((c) => c.id.toLowerCase() === params.id.toLowerCase());
  const title = cake ? `${cake.name} — CustomCakeAI Atelier` : "Cake Details — CustomCakeAI";
  return {
    title,
    description: cake?.desc || "Handcrafted artisanal cake baked fresh daily in Da Nang.",
  };
}

export default async function CakeDetailPage({ params }: PageProps) {
  const catalog = await getLiveCatalog();
  const initialCake =
    catalog.find((c) => c.id.toLowerCase() === params.id.toLowerCase()) || null;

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
