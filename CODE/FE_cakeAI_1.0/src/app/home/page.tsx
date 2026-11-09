import type { Metadata } from "next";
import ClientLayout from "@/layouts/ClientLayout";
import HomeView from "@/components/Client/Home";

export const metadata: Metadata = {
  title: "CustomCakeAI — Artisanal Cake Atelier Da Nang | Handcrafted Celebration Cakes",
  description:
    "Bespoke birthday cake customization powered by 2D AI Studio. Fresh artisanal Haute Pâtisserie crafted daily in Da Nang. Express local delivery, seamless VietQR payments.",
  openGraph: {
    title: "CustomCakeAI — Bespoke Artisanal Celebration Cakes Da Nang",
    description:
      "Order handcrafted cakes or personalize bespoke designs with 2D AI Studio. Fresh daily, metro Da Nang delivery.",
    url: "https://customcakeai.vercel.app/home",
    siteName: "CustomCakeAI",
    locale: "vi_VN",
    type: "website",
  },
};

export default function HomePage() {
  return (
    <ClientLayout>
      <HomeView />
    </ClientLayout>
  );
}
