"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";

export interface AdminReviewRow {
  id: string;
  product_id: string;
  customer_name: string;
  rating: number;
  comment: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
  products?: {
    name_en: string;
    slug: string;
  } | null;
}

export function AdminReviewsManager({
  initialReviews,
}: {
  initialReviews: AdminReviewRow[];
}) {
  const [reviews, setReviews] = useState<AdminReviewRow[]>(initialReviews);
  const [filter, setFilter] = useState<"all" | "approved" | "hidden">("all");

  const filtered = useMemo(() => {
    if (filter === "approved") return reviews.filter((r) => r.is_approved);
    if (filter === "hidden") return reviews.filter((r) => !r.is_approved);
    return reviews;
  }, [reviews, filter]);

  const toggleApproved = async (review: AdminReviewRow) => {
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_approved: !review.is_approved }),
      });
      const data = (await res.json()) as { review?: AdminReviewRow };
      if (res.ok && data.review) {
        setReviews((prev) =>
          prev.map((r) => (r.id === review.id ? data.review! : r))
        );
      }
    } catch {
      // Ignore toggle error
    }
  };

  const handleDelete = async (review: AdminReviewRow) => {
    if (!window.confirm(`Delete review by ${review.customer_name}?`)) return;
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== review.id));
      }
    } catch {
      // Ignore delete error
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
            Product Reviews Moderation
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#6B655E]">
            Approve, hide, or remove customer reviews across the storefront.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "all", label: `All (${reviews.length})` },
              {
                id: "approved",
                label: `Approved (${reviews.filter((r) => r.is_approved).length})`,
              },
              {
                id: "hidden",
                label: `Hidden (${reviews.filter((r) => !r.is_approved).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`h-8 rounded-md border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                filter === tab.id
                  ? "border-[#1C1917] bg-[#1C1917] text-white"
                  : "border-[#E5E0D8] bg-white text-[#6B655E] hover:border-[#C2592B] hover:text-[#1C1917]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-[#E5E0D8] bg-white p-10 text-center text-xs text-[#6B655E]">
          No reviews in this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((review) => (
            <div
              key={review.id}
              className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#1C1917]">
                      {review.customer_name}
                    </span>
                    {review.is_verified_purchase && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#C2592B]/25 bg-[#F7EBE4] px-2 py-0.5 text-[10.5px] font-semibold text-[#9E441E]">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        <span>Verified Purchase</span>
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-semibold ${
                        review.is_approved
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-stone-200 bg-stone-100 text-stone-600"
                      }`}
                    >
                      {review.is_approved ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>Visible</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" aria-hidden="true" />
                          <span>Hidden</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B655E]">
                    <div className="flex items-center gap-0.5 text-[#C2592B]">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3.5 w-3.5 ${
                            star <= review.rating
                              ? "fill-[#C2592B] text-[#C2592B]"
                              : "text-stone-300"
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    {review.products && (
                      <>
                        <span>•</span>
                        <Link
                          href={`/product/${review.products.slug}`}
                          target="_blank"
                          className="font-semibold text-[#1C1917] hover:text-[#C2592B] hover:underline"
                        >
                          {review.products.name_en}
                        </Link>
                      </>
                    )}
                    <span>•</span>
                    <span>
                      {new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleApproved(review)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
                  >
                    {review.is_approved ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5 text-[#6B655E]" aria-hidden="true" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                        <span>Approve</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(review)}
                    aria-label="Delete review"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E0D8] bg-white text-red-600 hover:border-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p className="rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3 text-xs leading-relaxed text-[#1C1917]">
                {review.comment}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
