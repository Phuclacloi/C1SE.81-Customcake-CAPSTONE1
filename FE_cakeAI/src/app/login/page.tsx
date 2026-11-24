import { Suspense } from "react";
import ClientLayout from "@/layouts/ClientLayout";
import { SignInView } from "@/components/Client/Auth";

export default function LoginPage() {
  return (
    <ClientLayout>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-xs text-[#71594D]">Loading sign-in...</div>}>
        <SignInView />
      </Suspense>
    </ClientLayout>
  );
}
