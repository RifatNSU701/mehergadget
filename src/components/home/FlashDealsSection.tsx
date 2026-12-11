"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Zap } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { getProducts } from "@/lib/dataService";
import { toBengaliDigits } from "@/lib/i18n";
import type { Product } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";

interface FlashDealsSectionProps {
  products?: Product[];
  onOrderNotify?: (message: string) => void;
}

const INITIAL_SECONDS = 14 * 3600 + 28 * 60 + 45;

export function FlashDealsSection({
  products,
  onOrderNotify,
}: FlashDealsSectionProps) {
  const { lang, t } = useLanguage();
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_SECONDS);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? INITIAL_SECONDS : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  const formatUnit = (val: number) => {
    const padded = String(val).padStart(2, "0");
    return lang === "bn" ? toBengaliDigits(padded) : padded;
  };

  const flashProducts = (products ?? getProducts()).filter(
    (product) => product.is_flash_deal
  );

  return (
    <section
      id="flash-deals"
      className="mx-auto max-w-7xl px-3.5 sm:px-6 scroll-mt-28"
    >
      <div className="rounded-lg border border-[#E5E0D8] bg-white p-3.5 sm:p-5">
        {/* Section Header with Countdown */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8]/70 pb-3.5">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#1C1917] text-[#D97745]">
                <Zap className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base sm:text-xl font-bold tracking-tight text-[#1C1917] leading-tight">
                  {t.flashDeals.title}
                </h2>
                <p className="hidden sm:block text-xs text-[#6B655E]">
                  {t.flashDeals.subtitle}
                </p>
              </div>
            </div>

            {/* Live Countdown Timer */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="hidden sm:inline font-medium text-[#6B655E] mr-1">
                {t.flashDeals.endsIn}
              </span>
              <span className="inline-flex min-w-[2rem] items-center justify-center rounded-md bg-[#1C1917] px-1.5 py-1 text-xs font-bold text-white tabular-nums">
                {formatUnit(hours)}
              </span>
              <span className="font-bold text-[#1C1917]">:</span>
              <span className="inline-flex min-w-[2rem] items-center justify-center rounded-md bg-[#1C1917] px-1.5 py-1 text-xs font-bold text-white tabular-nums">
                {formatUnit(minutes)}
              </span>
              <span className="font-bold text-[#1C1917]">:</span>
              <span className="inline-flex min-w-[2rem] items-center justify-center rounded-md bg-[#C2592B] px-1.5 py-1 text-xs font-bold text-white tabular-nums">
                {formatUnit(seconds)}
              </span>
            </div>
          </div>

          <Link
            href="/shop?sort=discount"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#C2592B] transition-colors hover:text-[#9E441E]"
          >
            <span>{t.flashDeals.viewAll}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* 2-col Mobile / 5-col Desktop Flash Deals Grid */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-5">
          {flashProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOrderNotify={onOrderNotify}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
