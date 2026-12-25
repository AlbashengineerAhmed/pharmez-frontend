import { Suspense } from "react";
import { SearchView } from "@/features/catalog/components/SearchView";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><LoadingSkeleton /></div>}>
      <SearchView />
    </Suspense>
  );
}
