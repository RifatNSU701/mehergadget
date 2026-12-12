"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Heart, ShieldCheck, ShoppingBag } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useWishlist } from "@/hooks/useWishlist";
import {
  getProductSavings,
  getProductTotalStock,
  getStockState,
} from "@/lib/dataService";
import { buildCartItemPayload, useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";
import type { Product } from "@/types/store";
import { BdtPrice } from "@/components/ui/BdtPrice";

interface ProductCardProps {
  product: Product;
  onOrderNotify?: (message: string) => void;
}

export function ProductCard({ product, onOrderNotify }: ProductCardProps) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const addItem = useCartStore((state) => state.addItem);
  const openCartDrawer = useUIStore((state) => state.openCartDrawer);
  const { isWishlisted, toggleWishlistProduct } = useWishlist();
  const [justAdded, setJustAdded] = useState(false);

  const savedInWishlist = isWishlisted(product.id, product.slug);

  const primaryImage =
    product.images.find((img) => img.is_primary) ?? product.images[0];
  const savings = getProductSavings(product.base_price, product.regular_price);
  const totalStock = getProductTotalStock(product);
  const stockState = getStockState(totalStock);

  const stockConfig = {
    in_stock: {
      label: t.productCard.inStock,
      className: "bg-[#F6F4F0] text-[#1C1917] border-[#E5E0D8]",
    },
    low_stock: {
      label: t.productCard.lowStock,
      className: "bg-amber-50 text-amber-800 border-amber-200/80",
    },
    out_of_stock: {
      label: t.productCard.outOfStock,
      className: "bg-red-50 text-red-700 border-red-200/80",
    },
  }[stockState];

  const warrantyLabel =
    product.warranty_type === "official"
      ? t.productCard.officialWarranty
      : t.productCard.unofficialWarranty;

  const uniqueColors = Array.from(
    new Map(
      product.variants.map((v) => [
        v.color_hex,
        {
          hex: v.color_hex,
          name: lang === "bn" && v.color_name_bn ? v.color_name_bn : v.color_name,
        },
      ])
    ).values()
  );

  const displayName = lang === "bn" ? product.name_bn : product.name_en;

  const handleAdd = (isQuickOrder: boolean) => {
    if (stockState === "out_of_stock") return;

    addItem(buildCartItemPayload(product), 1);

    if (isQuickOrder) {
      router.push("/checkout");
      return;
    }

    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
    openCartDrawer();

    if (onOrderNotify) {
      onOrderNotify(`${displayName} — ${t.header.addedToCartNotice}`);
    }
  };

  return (
    <article className="group flex flex-col rounded-lg border border-[#E5E0D8] bg-white p-2.5 sm:p-3.5 transition-colors duration-200 hover:border-[#C2592B]/50">
      {/* Studio Image Frame */}
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-square w-full overflow-hidden rounded-lg border border-[#E5E0D8]/70 bg-[#FAF9F7]"
      >
        {/* Top-left Save Matte Pill */}
        {savings > 0 && (
          <span className="absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded-md border border-[#C2592B]/20 bg-[#F7EBE4] px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-[#9E441E]">
            <span>{t.productCard.save}</span>
            <BdtPrice amount={savings} symbolClassName="text-[10px]" />
          </span>
        )}

        {/* Top-right Stock Status Tag */}
        <span
          className={`absolute right-2 top-2 z-10 inline-flex items-center rounded-md border px-1.5 py-0.5 text-[9.5px] sm:text-[10px] font-semibold ${stockConfig.className}`}
        >
          {stockConfig.label}
        </span>

        {primaryImage && (
          <Image
            src={primaryImage.url}
            alt={primaryImage.alt || displayName}
            width={320}
            height={320}
            unoptimized
            className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}

        {/* Bottom-right Wishlist Heart Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const added = toggleWishlistProduct(product);
            if (onOrderNotify) {
              onOrderNotify(
                `${displayName} — ${added ? t.wishlist.addedNotice : t.wishlist.removedNotice}`
              );
            }
          }}
          aria-label={
            savedInWishlist
              ? t.wishlist.removeFromWishlist
              : t.wishlist.addToWishlist
          }
          title={
            savedInWishlist
              ? t.wishlist.removeFromWishlist
              : t.wishlist.addToWishlist
          }
          className={`absolute bottom-2 right-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors cursor-pointer ${
            savedInWishlist
              ? "border-[#C2592B]/40 bg-[#F7EBE4] text-[#C2592B]"
              : "border-[#E5E0D8] bg-white/95 text-[#6B655E] hover:border-[#C2592B] hover:text-[#C2592B]"
          }`}
        >
          <Heart
            className={`h-3.5 w-3.5 ${savedInWishlist ? "fill-[#C2592B]" : ""}`}
            aria-hidden="true"
          />
        </button>
      </Link>

      {/* Metadata & Title */}
      <div className="mt-2.5 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B655E]">
            {product.brand_slug}
          </span>
          {uniqueColors.length > 0 && (
            <div className="flex items-center gap-1" aria-label="Available finishes">
              {uniqueColors.slice(0, 3).map((color, idx) => (
                <span
                  key={idx}
                  title={color.name}
                  className="h-2.5 w-2.5 rounded-full border border-[#D6D3CD]"
                  style={{ backgroundColor: color.hex }}
                />
              ))}
            </div>
          )}
        </div>

        <Link href={`/product/${product.slug}`} className="mt-1 block">
          <h3 className="line-clamp-2 min-h-[2.35rem] text-[12.5px] sm:text-sm font-bold leading-snug text-[#1C1917] transition-colors group-hover:text-[#C2592B]">
            {displayName}
          </h3>
        </Link>

        {/* Warranty & Condition Mini-Tags */}
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <span
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
              product.warranty_type === "official"
                ? "bg-[#F7EBE4] text-[#9E441E] border-[#C2592B]/20"
                : "bg-[#F6F4F0] text-[#6B655E] border-[#E5E0D8]"
            }`}
          >
            <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{warrantyLabel}</span>
          </span>
          {product.condition === "pre_owned" && (
            <span className="inline-flex items-center rounded border border-[#E5E0D8] bg-[#FAF9F7] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B655E]">
              {t.productCard.preOwned}
            </span>
          )}
        </div>

        {/* Pricing */}
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <BdtPrice
            amount={product.base_price}
            className="text-sm sm:text-base font-bold text-[#1C1917]"
          />
          {product.regular_price > product.base_price && (
            <BdtPrice
              amount={product.regular_price}
              className="text-[11px] sm:text-xs font-medium text-[#6B655E]/70 line-through"
            />
          )}
        </div>

        {/* Action Row */}
        <div className="mt-3 flex items-center gap-1.5 pt-1">
          <button
            type="button"
            disabled={stockState === "out_of_stock"}
            onClick={() => handleAdd(true)}
            className="flex h-8 sm:h-9 flex-1 items-center justify-center rounded-md bg-[#C2592B] px-2 text-[11.5px] sm:text-xs font-semibold text-white transition-colors hover:bg-[#9E441E] active:bg-[#853817] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {t.productCard.orderNow}
          </button>

          <button
            type="button"
            disabled={stockState === "out_of_stock"}
            onClick={() => handleAdd(false)}
            aria-label={t.productCard.addToCart}
            title={t.productCard.addToCart}
            className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer disabled:opacity-50 ${
              justAdded
                ? "border-[#C2592B] bg-[#F7EBE4] text-[#9E441E]"
                : "border-[#E5E0D8] bg-[#FAF9F7] text-[#1C1917] hover:border-[#C2592B] hover:text-[#C2592B]"
            }`}
          >
            {justAdded ? (
              <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            ) : (
              <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
