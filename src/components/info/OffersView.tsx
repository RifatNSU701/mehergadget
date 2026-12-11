"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ChevronRight, Flame, ShoppingBag, Tag } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { toBengaliDigits } from "@/lib/i18n";
import type { Product } from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";

interface OffersViewProps {
  products: Product[];
}

export function OffersView({ products }: OffersViewProps) {
  const { lang, t } = useLanguage();

  const offerProducts = useMemo(() => {
    const discounted = products.filter(
      (p) => p.is_active && (p.is_flash_deal || p.regular_price > p.base_price)
    );
    return [...discounted].sort((a, b) => {
      if (a.is_flash_deal !== b.is_flash_deal) {
        return a.is_flash_deal ? -1 : 1;
      }
      const saveA = Math.max(0, a.regular_price - a.base_price);
      const saveB = Math.max(0, b.regular_price - b.base_price);
      return saveB - saveA;
    });
  }, [products]);

  const countLabel =
    lang === "bn"
      ? `${toBengaliDigits(offerProducts.length)}টি অফার পণ্য`
      : `${offerProducts.length} Active Offers`;

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-9 space-y-6">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-[#6B655E]"
      >
        <Link href="/" className="hover:text-[#C2592B]">
          {t.pdp.home}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-semibold text-[#1C1917]">
          {t.footer.quickLinks.offers}
        </span>
      </nav>

      <header className="flex flex-col gap-4 rounded-lg border border-[#292524] bg-[#1C1917] px-5 py-6 text-white sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-7">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#C2592B]/40 bg-[#C2592B]/20 px-2.5 py-1 text-[11px] font-semibold text-[#F4B89A]">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.flashDeals.title}</span>
          </span>
          <h1 className="mt-2.5 text-xl sm:text-3xl font-bold tracking-tight">
            {t.footer.quickLinks.offers}
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-stone-300">
            {lang === "bn"
              ? "ফ্ল্যাশ ডিল এবং চলমান বিশেষ ছাড়ের আসল স্মার্টফোন, স্মার্টওয়াচ ও অডিও গ্যাজেট।"
              : "Live flash deals and discounted smartphones, smartwatches, and genuine accessories across MeherGadget."}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#3E3834] bg-[#292524] px-3 py-2 text-xs font-semibold text-stone-200">
            <Tag className="h-3.5 w-3.5 text-[#D97745]" aria-hidden="true" />
            <span>{countLabel}</span>
          </span>
          <Link
            href="/shop"
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E]"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.footer.quickLinks.allProducts}</span>
          </Link>
        </div>
      </header>

      {offerProducts.length === 0 ? (
        <div className="rounded-lg border border-[#E5E0D8] bg-white p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[#1C1917]">
            {lang === "bn"
              ? "এই মুহূর্তে কোনো বিশেষ অফার সক্রিয় নেই।"
              : "No active special offers right now."}
          </p>
          <Link
            href="/shop"
            className="inline-flex h-10 items-center rounded-md bg-[#C2592B] px-5 text-xs font-semibold text-white hover:bg-[#9E441E]"
          >
            {t.footer.quickLinks.allProducts}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {offerProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
