import { Skeleton } from "@/components/ui/skeleton";

export function LoadingSkeleton({
  variant = "cards",
  count = 4,
}: {
  variant?: "cards" | "table" | "detail";
  count?: number;
}) {
  if (variant === "table") {
    return (
      <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6">
        <Skeleton className="h-9 w-64" />
        {Array.from({ length: count }).map((_, idx) => (
          <Skeleton key={idx} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-[360px] w-full rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-48 rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4"
        >
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-9 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}
