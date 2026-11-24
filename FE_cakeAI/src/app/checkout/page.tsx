import { Suspense } from "react";
import type { Metadata } from "next";
import ClientLayout from "@/layouts/ClientLayout";
import CheckoutView from "@/components/Client/Checkout";

export const metadata: Metadata = {
  title: "Checkout — CustomCakeAI Atelier Da Nang",
  description:
    "Complete your artisanal celebration cake order. Secure 256-bit SSL encrypted checkout with dynamic VietQR and doorstep courier delivery in Da Nang.",
};

export default function CheckoutPage() {
  return (
    <ClientLayout>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#FFF8F4] flex items-center justify-center text-[#71594D] text-sm font-semibold">
            Loading Atelier Checkout...
          </div>
        }
      >
        <CheckoutView />
      </Suspense>
    </ClientLayout>
  );
}
