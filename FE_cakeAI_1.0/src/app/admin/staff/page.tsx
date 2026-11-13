import AdminLayout from "@/layouts/AdminLayout";
import AdminStaffManagementView from "@/components/Admin/Staff";

export default function AdminStaffPage() {
  return (
    <AdminLayout>
      <AdminStaffManagementView />
    </AdminLayout>
  );
}
