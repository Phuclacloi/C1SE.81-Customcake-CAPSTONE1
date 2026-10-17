import AdminLayout from "@/layouts/AdminLayout";
import { CakeCatalogManager } from "@/components/Sales/CakeCatalogManager";

export default function AdminCatalogPage() {
  return (
    <AdminLayout>
      <CakeCatalogManager portalRole="ADMIN" />
    </AdminLayout>
  );
}
