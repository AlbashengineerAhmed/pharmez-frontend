import { DeliveryOrderDetailView } from "@/features/delivery-dashboard/components/DeliveryOrderDetailView";

export default async function DeliveryOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DeliveryOrderDetailView orderId={id} />;
}
