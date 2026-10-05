import ClientLayout from "@/layouts/ClientLayout";
import { SignInView } from "@/components/Client/Auth";

export default function LoginPage() {
  return (
    <ClientLayout>
      <SignInView />
    </ClientLayout>
  );
}
