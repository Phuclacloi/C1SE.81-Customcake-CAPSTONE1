import { Suspense } from "react";
import type { Metadata } from "next";
import ClientLayout from "@/layouts/ClientLayout";
import MenuView from "@/components/Client/Menu";

export const metadata: Metadata = {
  title: "Artisan Cake Menu — CustomCakeAI Atelier Da Nang",
  description:
    "Explore our handcrafted cake catalog. Freshly baked morning creations with French butter and Da Lat fruits. Filter by occasion, flavor, price, and size.",
};

export default function MenuPage() {
  return (
    <ClientLayout>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#FFF8F4] flex items-center justify-center text-[#71594D] text-sm font-semibold">
            Loading Artisan Cake Menu...
          </div>
        }
      >
        <MenuView />
      </Suspense>
    </ClientLayout>
  );
}
