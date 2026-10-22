import { Suspense } from "react";
import ClientLayout from "@/layouts/ClientLayout";
import { ForgotPasswordView } from "@/components/Client/Auth";

export default function ForgotPasswordPage() {
  return (
    <ClientLayout>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-[#71594D]">Loading...</div>}>
        <ForgotPasswordView />
      </Suspense>
    </ClientLayout>
  );
}

