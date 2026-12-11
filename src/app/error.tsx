"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { lang } = useLanguage();
  const isBn = lang === "bn";

  useEffect(() => {
    console.error("[Storefront ErrorBoundary]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:py-20">
      <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        <div className="bg-[#1C1917] px-6 py-7 text-center text-white">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-lg border border-[#C2592B]/40 bg-[#292524] text-[#D97745]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-xl sm:text-2xl font-bold tracking-tight">
            {isBn ? "দুঃখিত, একটি সমস্যা হয়েছে" : "Something went wrong"}
          </h1>
        </div>

        <div className="p-6 sm:p-8 text-center space-y-5">
          <p className="mx-auto max-w-md text-xs sm:text-sm leading-relaxed text-[#6B655E]">
            {isBn
              ? "পৃষ্ঠাটি লোড করার সময় অপ্রত্যাশিত ত্রুটি দেখা দিয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
              : "An unexpected issue occurred while loading this page. Please try again or return to the storefront."}
          </p>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#C2592B] px-5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9E441E] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? "আবার চেষ্টা করুন" : "Try Again"}</span>
            </button>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#1C1917] bg-[#FAF9F7] px-5 text-xs sm:text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#1C1917] hover:text-white"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? "হোম পেজে যান" : "Back to Home"}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
