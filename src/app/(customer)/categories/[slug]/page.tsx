import { MedicinesCatalogView } from "@/features/catalog/components/MedicinesCatalogView";

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const formatted = slug.replace(/-/g, " ");
  return (
    <MedicinesCatalogView
      initialCategorySlug={slug}
      title={formatted.replace(/\b\w/g, (l) => l.toUpperCase())}
      subtitle={`Browse verified medicines and pharmacy prices in ${formatted}.`}
    />
  );
}
