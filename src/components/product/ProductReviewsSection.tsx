"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, ShieldCheck, Star } from "lucide-react";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { toBengaliDigits } from "@/lib/i18n";
import type { ProductReviewRecord } from "@/types/store";

interface ProductReviewsSectionProps {
  productId: string;
  productSlug: string;
  reviews: ProductReviewRecord[];
  averageRating: number;
  totalCount: number;
  onReviewAdded: (review: ProductReviewRecord) => void;
}

export function ProductReviewsSection({
  productId,
  productSlug,
  reviews,
  averageRating,
  totalCount,
  onReviewAdded,
}: ProductReviewsSectionProps) {
  const { lang, t } = useLanguage();
  const { user, isLoading: authLoading } = useCustomerAuth();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const countDisplay =
    lang === "bn" ? toBengaliDigits(totalCount) : String(totalCount);
  const avgDisplay =
    lang === "bn"
      ? toBengaliDigits(averageRating.toFixed(1))
      : averageRating.toFixed(1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (comment.trim().length < 5) {
      setErrorMsg(
        lang === "bn"
          ? "অনুগ্রহ করে কমপক্ষে ৫ অক্ষরের একটি রিভিউ লিখুন।"
          : "Please write a review of at least 5 characters."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment: comment.trim(), lang }),
      });
      const data = (await res.json()) as {
        review?: ProductReviewRecord;
        duplicate?: boolean;
        error?: string;
      };
      if (!res.ok || !data.review) {
        setErrorMsg(
          data.duplicate
            ? t.reviews.duplicateReviewError
            : data.error || "Could not submit review."
        );
        return;
      }

      onReviewAdded(data.review);
      setComment("");
      setRating(5);
      setSuccessMsg(t.reviews.reviewSubmitted);
    } catch {
      setErrorMsg(
        lang === "bn"
          ? "রিভিউ জমা দেওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।"
          : "Could not submit review. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="customer-reviews"
      className="mt-8 sm:mt-10 rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base sm:text-xl font-bold tracking-tight text-[#1C1917]">
            {t.reviews.sectionTitle}
          </h2>
          {totalCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-2.5 py-1 text-xs font-bold text-[#9E441E]">
              <Star className="h-3.5 w-3.5 fill-[#C2592B] text-[#C2592B]" aria-hidden="true" />
              <span>{avgDisplay}</span>
              <span className="font-medium">
                ({countDisplay}{" "}
                {totalCount === 1
                  ? t.reviews.reviewSingular
                  : t.reviews.reviewsCount}
                )
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Approved Reviews List */}
        <div className="lg:col-span-7 space-y-3">
          {reviews.length === 0 ? (
            <div className="rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-6 text-center text-xs sm:text-sm text-[#6B655E]">
              {t.reviews.noReviews}
            </div>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold text-[#1C1917]">
                      {rev.customer_name}
                    </span>
                    {rev.is_verified_purchase && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#C2592B]/25 bg-[#F7EBE4] px-1.5 py-0.5 text-[10px] font-semibold text-[#9E441E]">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        <span>{t.reviews.verifiedPurchase}</span>
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#6B655E]">
                    {new Date(rev.created_at).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-3.5 w-3.5 ${
                        star <= rev.rating
                          ? "fill-[#C2592B] text-[#C2592B]"
                          : "text-stone-300"
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-[#1C1917]">
                  {rev.comment}
                </p>
              </article>
            ))
          )}
        </div>

        {/* Right: Write a Review Form */}
        <div className="lg:col-span-5">
          <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-4 sm:p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#1C1917]">
              {t.reviews.writeReviewTitle}
            </h3>

            {!authLoading && !user ? (
              <div className="space-y-3 text-xs text-[#6B655E]">
                <p>{t.reviews.signInToReview}</p>
                <Link
                  href={`/account/login?redirect=${encodeURIComponent(`/product/${productSlug}`)}`}
                  className="inline-flex h-9 items-center justify-center rounded-md bg-[#1C1917] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#C2592B]"
                >
                  {t.reviews.signInLink}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {errorMsg && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {errorMsg}
                  </div>
                )}
                {successMsg && (
                  <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <div>
                  <p className="text-xs font-semibold text-[#1C1917] mb-1.5">
                    {t.reviews.yourRating}
                  </p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`${star} stars`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`h-5 w-5 transition-colors ${
                            star <= rating
                              ? "fill-[#C2592B] text-[#C2592B]"
                              : "text-stone-300 hover:text-[#C2592B]/60"
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="review-comment"
                    className="block text-xs font-semibold text-[#1C1917]"
                  >
                    {t.reviews.yourComment}
                  </label>
                  <textarea
                    id="review-comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t.reviews.commentPlaceholder}
                    className="mt-1.5 w-full rounded-md border border-[#E5E0D8] bg-white p-3 text-xs sm:text-sm text-[#1C1917] placeholder:text-[#6B655E]/70 focus:border-[#C2592B] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E] disabled:opacity-60 cursor-pointer"
                >
                  {submitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    {submitting
                      ? t.reviews.submittingReviewBtn
                      : t.reviews.submitReviewBtn}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
