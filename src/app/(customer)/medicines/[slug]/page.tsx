import { MedicineDetailView } from "@/features/catalog/components/MedicineDetailView";

export default async function MedicineDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <MedicineDetailView slug={slug} />;
}
