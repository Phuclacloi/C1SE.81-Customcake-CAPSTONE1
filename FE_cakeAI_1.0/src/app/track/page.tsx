import { Suspense } from "react";
import ClientLayout from "@/layouts/ClientLayout";
import TrackOrderView from "@/components/Client/Track";

export default function TrackPage() {
  return (
    <ClientLayout>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-xs text-[#71594D]">Loading order tracking...</div>}>
        <TrackOrderView />
      </Suspense>
    </ClientLayout>
  );
}
