import { Suspense } from "react";
import { OrderDetailView } from "@/features/orders/components/OrderDetailView";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><LoadingSkeleton variant="detail" /></div>}>
      <OrderDetailView orderId={id} />
    </Suspense>
  );
}
