import type { Metadata } from "next";
import ClientLayout from "@/layouts/ClientLayout";
import HomeView from "@/components/Client/Home";

export const metadata: Metadata = {
  title: "CustomCakeAI — Tiệm Bánh Cao Cấp Đà Nẵng | Đặt Bánh Sinh Nhật Handcrafted",
  description:
    "Thiết kế bánh sinh nhật bespoke theo yêu cầu bằng 2D AI Studio. Bánh mẫu cao cấp Haute Pâtisserie tươi mỗi ngày tại Đà Nẵng. Giao nhanh nội thành, thanh toán VietQR.",
  openGraph: {
    title: "CustomCakeAI — Tiệm Bánh Sinh Nhật Bespoke Đà Nẵng",
    description:
      "Đặt bánh sinh nhật handcrafted hoặc tự thiết kế bằng 2D AI Studio. Tươi mỗi sáng, giao nội thành Đà Nẵng.",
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
