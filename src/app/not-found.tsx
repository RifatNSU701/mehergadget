"use client";

import Link from "next/link";
import { ArrowLeft, Compass, ShoppingBag } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export default function NotFoundPage() {
  const { lang } = useLanguage();
  const isBn = lang === "bn";

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:py-20">
      <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        <div className="bg-[#1C1917] px-6 py-7 text-center text-white">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-lg border border-[#C2592B]/40 bg-[#292524] text-[#D97745]">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs font-bold uppercase tracking-widest text-[#F4B89A]">
            {isBn ? "ত্রুটি ৪০৪" : "Error 404"}
          </p>
          <h1 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight">
            {isBn ? "পৃষ্ঠাটি খুঁজে পাওয়া যায়নি" : "Page Not Found"}
          </h1>
        </div>

        <div className="p-6 sm:p-8 text-center space-y-5">
          <p className="mx-auto max-w-md text-xs sm:text-sm leading-relaxed text-[#6B655E]">
            {isBn
              ? "আপনি যে পৃষ্ঠা বা পণ্যটি খুঁজছেন তা সরানো হয়েছে বা বর্তমানে উপলব্ধ নেই।"
              : "The page or product you are looking for may have moved or is no longer available."}
          </p>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#C2592B] px-5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9E441E]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? "হোম পেজে ফিরে যান" : "Back to Home"}</span>
            </Link>
            <Link
              href="/shop"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#1C1917] bg-[#FAF9F7] px-5 text-xs sm:text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#1C1917] hover:text-white"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? "সকল গ্যাজেট দেখুন" : "Browse Shop"}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
