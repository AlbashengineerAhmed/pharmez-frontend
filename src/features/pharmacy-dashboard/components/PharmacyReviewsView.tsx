"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { reviewsApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/utils/date";

export function PharmacyReviewsView() {
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? (isMockApiMode() ? "ph-1" : "");
  const queryClient = useQueryClient();
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", "pharmacy", pharmacyId],
    queryFn: () =>
      reviewsApi.listReviews({ targetType: "pharmacy", targetId: pharmacyId }),
    enabled: Boolean(pharmacyId),
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, reply }: { id: string; reply: string }) =>
      reviewsApi.replyToReview(id, reply),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("Reply posted to review");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to post reply");
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Customer Reviews</h2>
        <p className="text-sm text-slate-500">
          Monitor patient satisfaction and reply publicly to feedback.
        </p>
      </div>

      <div className="space-y-4">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="font-bold text-slate-900">{rev.customerName}</p>
              <span className="text-xs text-slate-400">
                {formatDate(rev.createdAt)}
              </span>
            </div>
            <div className="flex items-center gap-0.5 text-amber-500">
              {Array.from({ length: rev.rating }).map((_, idx) => (
                <Star key={idx} className="h-4 w-4 fill-current" />
              ))}
            </div>
            <p className="text-sm text-slate-600">{rev.comment}</p>

            {rev.pharmacyReply ? (
              <div className="rounded-2xl border border-[#b9cef0] bg-[#eaf0fa] p-3.5 text-xs text-[#13294e]">
                <span className="font-bold">Your Reply: </span>
                {rev.pharmacyReply}
              </div>
            ) : (
              <div className="flex gap-2 pt-2">
                <Input
                  value={replyDrafts[rev.id] ?? ""}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                  }
                  placeholder="Write a polite pharmacy response..."
                />
                <Button
                  size="sm"
                  onClick={() => {
                    const txt = replyDrafts[rev.id]?.trim();
                    if (txt) replyMutation.mutate({ id: rev.id, reply: txt });
                  }}
                >
                  Reply
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
