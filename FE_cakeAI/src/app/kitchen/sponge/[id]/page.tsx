import KitchenLayout from "@/layouts/KitchenLayout";
import SpongeDetailView from "@/components/Kitchen/SpongeDetail";

export default function SpongeDetailPage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <KitchenLayout>
      <SpongeDetailView orderCode={params.id} />
    </KitchenLayout>
  );
}
