import { Suspense } from "react";
import type { Metadata } from "next";
import ClientLayout from "@/layouts/ClientLayout";
import CakeDetailView from "@/components/Client/Menu/CakeDetailView";
import { MENU_CAKES } from "@/components/Client/Menu/menuData";

interface PageProps {
  params: {
    id: string;
  };
}

export const dynamicParams = true;

export function generateStaticParams() {
  return MENU_CAKES.map((c) => ({
    id: c.id,
  }));
}

export function generateMetadata({ params }: PageProps): Metadata {
  const cake = MENU_CAKES.find(
    (c) => c.id.toLowerCase() === params.id.toLowerCase()
  );
  const title = cake ? `${cake.name} — CustomCakeAI Atelier` : "Cake Details — CustomCakeAI";
  return {
    title,
    description: cake?.desc || "Handcrafted artisanal cake baked fresh daily in Da Nang.",
  };
}

export default function CakeDetailPage({ params }: PageProps) {
  return (
    <ClientLayout>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#FFF8F4] flex items-center justify-center text-[#71594D] text-sm font-semibold">
            Loading Cake Details...
          </div>
        }
      >
        <CakeDetailView cakeId={params.id} />
      </Suspense>
    </ClientLayout>
  );
}
