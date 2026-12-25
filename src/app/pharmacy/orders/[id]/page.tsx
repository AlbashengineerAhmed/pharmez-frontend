import { PharmacyOrderDetailView } from "@/features/pharmacy-dashboard/components/PharmacyOrderDetailView";

export default async function PharmacyOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PharmacyOrderDetailView orderId={id} />;
}
