"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useWishlist } from "@/hooks/useWishlist";
import { toBengaliDigits } from "@/lib/i18n";
import { buildCartItemPayload, useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";
import type { WishlistItem } from "@/store/wishlistStore";
import type { Product } from "@/types/store";
import { BdtPrice } from "@/components/ui/BdtPrice";

interface WishlistViewProps {
  catalogProducts?: Product[];
  embedded?: boolean;
}

export function WishlistView({
  catalogProducts = [],
  embedded = false,
}: WishlistViewProps) {
  const { lang, t } = useLanguage();
  const { hydrated, items, removeWishlistItem } = useWishlist();
  const addCartItem = useCartStore((state) => state.addItem);
  const openCartDrawer = useUIStore((state) => state.openCartDrawer);

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of catalogProducts) {
      map.set(p.id, p);
      map.set(p.slug, p);
    }
    return map;
  }, [catalogProducts]);

  const handleAddToCart = (entry: WishlistItem) => {
    const liveProduct =
      productMap.get(entry.productId) ?? productMap.get(entry.slug);

    if (liveProduct) {
      addCartItem(buildCartItemPayload(liveProduct), 1);
    } else {
      addCartItem(
        {
          id: `${entry.productId}__default`,
          productId: entry.productId,
          variantId: "default",
          slug: entry.slug,
          name_en: entry.name_en,
          name_bn: entry.name_bn,
          image: entry.image,
          variantLabel: "",
          sku: entry.slug.toUpperCase(),
          price: entry.base_price,
          regularPrice: entry.regular_price,
        },
        1
      );
    }
    openCartDrawer();
  };

  const countLabel =
    lang === "bn"
      ? `${toBengaliDigits(items.length)}টি পণ্য`
      : `${items.length} Saved`;

  const gridBody = !hydrated ? (
    <div className="rounded-lg border border-[#E5E0D8] bg-white p-8 text-center text-xs text-[#6B655E]">
      Loading wishlist...
    </div>
  ) : items.length === 0 ? (
    <div className="rounded-lg border border-[#E5E0D8] bg-white p-8 sm:p-12 text-center space-y-3">
      <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] text-[#C2592B]">
        <Heart className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="text-base font-bold text-[#1C1917]">
        {t.wishlist.emptyTitle}
      </h2>
      <p className="mx-auto max-w-md text-xs sm:text-sm text-[#6B655E]">
        {t.wishlist.emptyDesc}
      </p>
      <Link
        href="/shop"
        className="inline-flex h-10 items-center justify-center rounded-md bg-[#C2592B] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E]"
      >
        {t.wishlist.browseShopBtn}
      </Link>
    </div>
  ) : (
    <div
      className={`grid gap-3 sm:gap-4 ${
        embedded
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          : "grid-cols-2 lg:grid-cols-4"
      }`}
    >
      {items.map((entry) => {
        const live =
          productMap.get(entry.productId) ?? productMap.get(entry.slug);
        const name =
          lang === "bn"
            ? live?.name_bn || entry.name_bn
            : live?.name_en || entry.name_en;
        const price = live?.base_price ?? entry.base_price;
        const regularPrice = live?.regular_price ?? entry.regular_price;
        const imgUrl =
          live?.images.find((i) => i.is_primary)?.url ??
          live?.images[0]?.url ??
          entry.image;

        return (
          <article
            key={entry.slug || entry.productId}
            className="flex flex-col rounded-lg border border-[#E5E0D8] bg-white p-3 transition-colors hover:border-[#C2592B]/50"
          >
            <Link
              href={`/product/${entry.slug}`}
              className="relative block aspect-square overflow-hidden rounded-lg border border-[#E5E0D8]/70 bg-[#FAF9F7]"
            >
              <Image
                src={imgUrl || "/images/products/detail-retail-box.svg"}
                alt={name}
                width={280}
                height={280}
                unoptimized
                className="h-full w-full object-contain p-3"
              />
            </Link>

            <div className="mt-2.5 flex flex-1 flex-col">
              {entry.brand_slug && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B655E]">
                  {entry.brand_slug}
                </span>
              )}
              <Link href={`/product/${entry.slug}`} className="mt-0.5 block">
                <h3 className="line-clamp-2 min-h-[2.25rem] text-xs sm:text-sm font-bold text-[#1C1917] hover:text-[#C2592B]">
                  {name}
                </h3>
              </Link>

              <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
                <BdtPrice
                  amount={price}
                  className="text-sm sm:text-base font-bold text-[#1C1917]"
                />
                {regularPrice > price && (
                  <BdtPrice
                    amount={regularPrice}
                    className="text-[11px] text-[#6B655E] line-through"
                  />
                )}
              </div>

              <div className="mt-3 flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleAddToCart(entry)}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#C2592B] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E] cursor-pointer"
                >
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="truncate">{t.wishlist.addToCartBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    removeWishlistItem(entry.productId, entry.slug)
                  }
                  aria-label={t.wishlist.removeBtn}
                  title={t.wishlist.removeBtn}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E] transition-colors hover:border-red-300 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );

  if (embedded) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-[#E5E0D8] bg-white px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-[#1C1917]">
              {t.wishlist.title}
            </h2>
            <p className="text-xs text-[#6B655E]">{t.wishlist.subtitle}</p>
          </div>
          <span className="rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 py-1 text-xs font-semibold text-[#1C1917]">
            {countLabel}
          </span>
        </div>
        {gridBody}
      </div>
    );
  }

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
          {t.wishlist.title}
        </span>
      </nav>

      <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#292524] bg-[#1C1917] px-5 py-6 text-white sm:px-8">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {t.wishlist.title}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-stone-300">
            {t.wishlist.subtitle}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#3E3834] bg-[#292524] px-3 py-1.5 text-xs font-semibold text-stone-200">
          <Heart className="h-3.5 w-3.5 text-[#D97745]" aria-hidden="true" />
          <span>{countLabel}</span>
        </span>
      </header>

      {gridBody}
    </div>
  );
}
