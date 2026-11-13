import { Suspense } from "react";
import ClientLayout from "@/layouts/ClientLayout";
import { RegisterView } from "@/components/Client/Auth";

export default function RegisterPage() {
  return (
    <ClientLayout>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-xs text-[#71594D]">Loading registration...</div>}>
        <RegisterView />
      </Suspense>
    </ClientLayout>
  );
}
