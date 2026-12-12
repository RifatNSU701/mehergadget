"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useWishlist } from "@/hooks/useWishlist";
import {
  getBrandBySlug,
  getCategoryBySlug,
  getProductSavings,
  getStockState,
} from "@/lib/dataService";
import { formatBDT, toBengaliDigits } from "@/lib/i18n";
import { buildCartItemPayload, useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";
import type {
  BrandRecord,
  CategoryRecord,
  Product,
  ProductReviewRecord,
  ProductSpec,
  ProductVariant,
} from "@/types/store";
import { BdtPrice } from "@/components/ui/BdtPrice";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductReviewsSection } from "@/components/product/ProductReviewsSection";

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  categoryInfo?: CategoryRecord;
  brandInfo?: BrandRecord;
}

export function ProductDetailView({
  product,
  relatedProducts,
  categoryInfo,
  brandInfo,
}: ProductDetailViewProps) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const addItem = useCartStore((state) => state.addItem);
  const openCartDrawer = useUIStore((state) => state.openCartDrawer);
  const { isWishlisted, toggleWishlistProduct } = useWishlist();
  const savedInWishlist = isWishlisted(product.id, product.slug);

  const [reviews, setReviews] = useState<ProductReviewRecord[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product.variants[0]?.id ?? ""
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"specs" | "description" | "policy">(
    "specs"
  );
  const [openAccordion, setOpenAccordion] = useState<
    "specs" | "description" | "policy" | null
  >("specs");
  const [justAdded, setJustAdded] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/products/${product.id}/reviews`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            reviews?: ProductReviewRecord[];
            averageRating?: number;
            totalCount?: number;
          } | null
        ) => {
          if (!cancelled && data) {
            setReviews(data.reviews ?? []);
            setAverageRating(data.averageRating ?? 0);
            setReviewCount(data.totalCount ?? 0);
          }
        }
      )
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  const handleReviewAdded = (newReview: ProductReviewRecord) => {
    setReviews((prev) => {
      const next = [newReview, ...prev];
      const nextCount = next.length;
      const sum = next.reduce((acc, r) => acc + r.rating, 0);
      setReviewCount(nextCount);
      setAverageRating(
        nextCount > 0 ? Number((sum / nextCount).toFixed(1)) : 0
      );
      return next;
    });
  };

  const selectedVariant: ProductVariant | undefined = useMemo(
    () =>
      product.variants.find((v) => v.id === selectedVariantId) ??
      product.variants[0],
    [product.variants, selectedVariantId]
  );

  // Unique options for Color, RAM/Storage, Region
  const colorOptions = useMemo(() => {
    const map = new Map<
      string,
      { color_name: string; color_name_bn?: string; color_hex: string }
    >();
    for (const v of product.variants) {
      if (!map.has(v.color_name)) {
        map.set(v.color_name, {
          color_name: v.color_name,
          color_name_bn: v.color_name_bn,
          color_hex: v.color_hex,
        });
      }
    }
    return Array.from(map.values());
  }, [product.variants]);

  const ramStorageOptions = useMemo(() => {
    const map = new Map<string, { ram: string; storage: string; key: string }>();
    for (const v of product.variants) {
      const key = `${v.ram}|${v.storage}`;
      if (!map.has(key)) {
        map.set(key, { ram: v.ram, storage: v.storage, key });
      }
    }
    return Array.from(map.values());
  }, [product.variants]);

  const regionOptions = useMemo(
    () => Array.from(new Set(product.variants.map((v) => v.region))),
    [product.variants]
  );

  const selectVariantByAttribute = (
    attr: Partial<Pick<ProductVariant, "color_name" | "ram" | "storage" | "region">>
  ) => {
    const targetColor = attr.color_name ?? selectedVariant?.color_name;
    const targetRam = attr.ram ?? selectedVariant?.ram;
    const targetStorage = attr.storage ?? selectedVariant?.storage;
    const targetRegion = attr.region ?? selectedVariant?.region;

    const exact = product.variants.find(
      (v) =>
        v.color_name === targetColor &&
        v.ram === targetRam &&
        v.storage === targetStorage &&
        v.region === targetRegion
    );
    if (exact) {
      setSelectedVariantId(exact.id);
      setQuantity(1);
      return;
    }

    // Fallback: match the newly clicked attribute first, preferring current remaining attributes
    const fallback =
      product.variants.find((v) => {
        if (attr.color_name && v.color_name !== attr.color_name) return false;
        if (attr.ram && v.ram !== attr.ram) return false;
        if (attr.storage && v.storage !== attr.storage) return false;
        if (attr.region && v.region !== attr.region) return false;
        return true;
      }) ?? product.variants[0];

    if (fallback) {
      setSelectedVariantId(fallback.id);
      setQuantity(1);
    }
  };

  const displayPrice = selectedVariant?.price ?? product.base_price;
  const displayRegularPrice =
    selectedVariant?.regular_price ?? product.regular_price;
  const savings = getProductSavings(displayPrice, displayRegularPrice);
  const stockQty = selectedVariant?.stock_qty ?? 0;
  const stockState = getStockState(stockQty);

  const displayName = lang === "bn" ? product.name_bn : product.name_en;
  const displayShortDesc =
    lang === "bn" ? product.short_desc_bn : product.short_desc_en;
  const displayDesc =
    lang === "bn" ? product.description_bn : product.description_en;
  const warrantyLabel =
    lang === "bn" ? product.warranty_label_bn : product.warranty_label_en;

  const category = categoryInfo ?? getCategoryBySlug(product.category_slug);
  const brand = brandInfo ?? getBrandBySlug(product.brand_slug);

  const activeImage =
    product.images[activeImageIdx] ?? product.images[0];

  const stockBadge = {
    in_stock: {
      label: t.productCard.inStock,
      className: "bg-[#F7EBE4] text-[#9E441E] border-[#C2592B]/25",
    },
    low_stock: {
      label: `${lang === "bn" ? toBengaliDigits(stockQty) : stockQty} ${t.pdp.unitLeft}`,
      className: "bg-amber-50 text-amber-800 border-amber-200",
    },
    out_of_stock: {
      label: t.productCard.outOfStock,
      className: "bg-red-50 text-red-700 border-red-200",
    },
  }[stockState];

  const selectedVariantSummary = selectedVariant
    ? `${
        lang === "bn" && selectedVariant.color_name_bn
          ? selectedVariant.color_name_bn
          : selectedVariant.color_name
      } • ${selectedVariant.ram} / ${selectedVariant.storage} (${selectedVariant.region})`
    : "";

  const whatsappUrl = useMemo(() => {
    const text = `${t.pdp.whatsappTemplate} ${displayName}${
      selectedVariantSummary ? ` (${selectedVariantSummary})` : ""
    } × ${quantity} — ${formatBDT(displayPrice * quantity, lang)}`;
    return `https://wa.me/8801700000000?text=${encodeURIComponent(text)}`;
  }, [
    t.pdp.whatsappTemplate,
    displayName,
    selectedVariantSummary,
    quantity,
    displayPrice,
    lang,
  ]);

  const handleAddToCart = (isOrderNow: boolean) => {
    if (stockState === "out_of_stock") return;
    addItem(buildCartItemPayload(product, selectedVariant), quantity);

    if (isOrderNow) {
      router.push("/checkout");
      return;
    }

    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1500);
    openCartDrawer();
  };

  // Group specifications cleanly
  const groupedSpecs = useMemo(() => {
    const order: ProductSpec["group"][] = [
      "Display",
      "Performance",
      "Camera",
      "Battery",
      "General",
    ];
    return order
      .map((group) => ({
        group,
        items: product.specs.filter((s) => s.group === group),
      }))
      .filter((entry) => entry.items.length > 0);
  }, [product.specs]);

  const formattedQty =
    lang === "bn" ? toBengaliDigits(quantity) : String(quantity);
  const formattedStockQty =
    lang === "bn" ? toBengaliDigits(stockQty) : String(stockQty);

  return (
    <div className="mx-auto max-w-7xl px-3.5 pt-4 pb-24 sm:px-6 sm:pt-5 lg:pb-12">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B655E] mb-4"
      >
        <Link href="/" className="hover:text-[#C2592B]">
          {t.pdp.home}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link href="/shop" className="hover:text-[#C2592B]">
          {t.pdp.shop}
        </Link>
        {category && (
          <>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link
              href={`/category/${category.slug}`}
              className="hover:text-[#C2592B]"
            >
              {lang === "bn" ? category.name_bn : category.name_en}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="truncate font-semibold text-[#1C1917] max-w-[180px] sm:max-w-none">
          {displayName}
        </span>
      </nav>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left: Multi-Image Gallery (5 cols on lg) */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28 space-y-3">
            {/* Main Matte Studio Frame */}
            <div
              className="relative aspect-square w-full overflow-hidden rounded-lg border border-[#E5E0D8] bg-[#FAF9F7]"
              onTouchStart={(e) =>
                setTouchStartX(e.touches[0]?.clientX ?? null)
              }
              onTouchEnd={(e) => {
                if (touchStartX === null || product.images.length <= 1) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartX;
                const diff = touchStartX - endX;
                if (Math.abs(diff) > 35) {
                  setActiveImageIdx((prev) =>
                    diff > 0
                      ? (prev + 1) % product.images.length
                      : (prev - 1 + product.images.length) %
                        product.images.length
                  );
                }
                setTouchStartX(null);
              }}
            >
              {savings > 0 && (
                <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-md border border-[#C2592B]/20 bg-[#F7EBE4] px-2.5 py-1 text-xs font-semibold text-[#9E441E]">
                  <span>{t.productCard.save}</span>
                  <BdtPrice amount={savings} symbolClassName="text-[11px]" />
                </span>
              )}

              {activeImage && (
                <Image
                  src={activeImage.url}
                  alt={activeImage.alt || displayName}
                  width={560}
                  height={560}
                  unoptimized
                  priority
                  className="h-full w-full object-contain p-6 sm:p-8"
                />
              )}

              {/* Desktop prev/next arrows if >1 image */}
              {product.images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setActiveImageIdx(
                        (prev) =>
                          (prev - 1 + product.images.length) %
                          product.images.length
                      )
                    }
                    className="hidden sm:inline-flex absolute left-2.5 top-1/2 -translate-y-1/2 h-8 w-8 items-center justify-center rounded-md border border-[#E5E0D8] bg-white text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() =>
                      setActiveImageIdx(
                        (prev) => (prev + 1) % product.images.length
                      )
                    }
                    className="hidden sm:inline-flex absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 items-center justify-center rounded-md border border-[#E5E0D8] bg-white text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              )}

              {/* Mobile Carousel Dots */}
              {product.images.length > 1 && (
                <div className="flex sm:hidden absolute bottom-3 inset-x-0 justify-center gap-1.5">
                  {product.images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      aria-label={`View image ${idx + 1}`}
                      onClick={() => setActiveImageIdx(idx)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeImageIdx
                          ? "w-5 bg-[#C2592B]"
                          : "w-1.5 bg-[#D6D3CD]"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Thumbnail Strip (Desktop & Tablet) */}
            {product.images.length > 1 && (
              <div className="hidden sm:grid grid-cols-4 gap-2.5">
                {product.images.map((img, idx) => {
                  const isActive = idx === activeImageIdx;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`aspect-square overflow-hidden rounded-lg border bg-[#FAF9F7] p-2 transition-colors cursor-pointer ${
                        isActive
                          ? "border-[#C2592B] ring-1 ring-[#C2592B]"
                          : "border-[#E5E0D8] hover:border-[#C2592B]/60"
                      }`}
                    >
                      <Image
                        src={img.url}
                        alt={img.alt}
                        width={120}
                        height={120}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Product Info, Variant Selector & Actions (7 cols on lg) */}
        <div className="lg:col-span-7">
          <div className="rounded-lg border border-[#E5E0D8] bg-white p-4 sm:p-6 space-y-5">
            {/* Brand + Status Badges */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {brand && (
                  <Link
                    href={`/shop?brand=${brand.slug}`}
                    className="rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#1C1917] hover:border-[#C2592B] hover:text-[#C2592B]"
                  >
                    {brand.name}
                  </Link>
                )}
                <span className="rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2 py-0.5 text-[11px] font-semibold text-[#6B655E]">
                  {product.condition === "brand_new"
                    ? t.productCard.brandNew
                    : t.productCard.preOwned}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${stockBadge.className}`}
                >
                  {stockBadge.label}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {selectedVariant && (
                  <span className="text-[11px] font-mono text-[#6B655E]">
                    {t.pdp.skuLabel}: {selectedVariant.sku}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const added = toggleWishlistProduct(product);
                    setToastMessage(
                      `${displayName} — ${added ? t.wishlist.addedNotice : t.wishlist.removedNotice}`
                    );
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
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                    savedInWishlist
                      ? "border-[#C2592B]/40 bg-[#F7EBE4] text-[#C2592B]"
                      : "border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E] hover:border-[#C2592B] hover:text-[#C2592B]"
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${savedInWishlist ? "fill-[#C2592B]" : ""}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {/* Title & Subtitle */}
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-[1.65rem] font-bold tracking-tight text-[#1C1917] leading-snug">
                {displayName}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#6B655E]">
                {displayShortDesc}
              </p>
              {reviewCount > 0 && (
                <a
                  href="#customer-reviews"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] hover:text-[#C2592B]"
                >
                  <Star
                    className="h-3.5 w-3.5 fill-[#C2592B] text-[#C2592B]"
                    aria-hidden="true"
                  />
                  <span>
                    {lang === "bn"
                      ? toBengaliDigits(averageRating.toFixed(1))
                      : averageRating.toFixed(1)}
                  </span>
                  <span className="text-[#6B655E]">
                    ({lang === "bn" ? toBengaliDigits(reviewCount) : reviewCount}{" "}
                    {reviewCount === 1
                      ? t.reviews.reviewSingular
                      : t.reviews.reviewsCount}
                    )
                  </span>
                </a>
              )}
            </div>

            {/* Price & Warranty Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-3.5">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <BdtPrice
                  amount={displayPrice}
                  className="text-2xl sm:text-3xl font-bold text-[#1C1917]"
                />
                {displayRegularPrice > displayPrice && (
                  <BdtPrice
                    amount={displayRegularPrice}
                    className="text-sm sm:text-base font-medium text-[#6B655E] line-through"
                  />
                )}
                {savings > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#C2592B]/20 bg-[#F7EBE4] px-2 py-0.5 text-xs font-semibold text-[#9E441E]">
                    <span>{t.productCard.save}</span>
                    <BdtPrice amount={savings} symbolClassName="text-[11px]" />
                  </span>
                )}
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-white px-2.5 py-1 text-xs font-semibold text-[#1C1917]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
                <span>{warrantyLabel}</span>
              </span>
            </div>

            {/* Variant Selectors */}
            <div className="space-y-4 border-t border-[#E5E0D8] pt-4">
              {/* 1. Color Selector */}
              {colorOptions.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B655E]">
                    {t.pdp.selectColor}:{" "}
                    <span className="text-[#1C1917] normal-case font-semibold">
                      {lang === "bn" && selectedVariant?.color_name_bn
                        ? selectedVariant.color_name_bn
                        : selectedVariant?.color_name}
                    </span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {colorOptions.map((c) => {
                      const isActive =
                        selectedVariant?.color_name === c.color_name;
                      const label =
                        lang === "bn" && c.color_name_bn
                          ? c.color_name_bn
                          : c.color_name;
                      return (
                        <button
                          key={c.color_name}
                          type="button"
                          onClick={() =>
                            selectVariantByAttribute({
                              color_name: c.color_name,
                            })
                          }
                          className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? "border-[#C2592B] bg-[#F7EBE4] text-[#9E441E]"
                              : "border-[#E5E0D8] bg-white text-[#1C1917] hover:border-[#C2592B]/60"
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-[#D6D3CD]"
                            style={{ backgroundColor: c.color_hex }}
                          />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2. RAM / Storage Selector */}
              {ramStorageOptions.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B655E]">
                    {t.pdp.selectRamStorage}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ramStorageOptions.map((opt) => {
                      const isActive =
                        selectedVariant?.ram === opt.ram &&
                        selectedVariant?.storage === opt.storage;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() =>
                            selectVariantByAttribute({
                              ram: opt.ram,
                              storage: opt.storage,
                            })
                          }
                          className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? "border-[#1C1917] bg-[#1C1917] text-white"
                              : "border-[#E5E0D8] bg-white text-[#1C1917] hover:border-[#C2592B]/60"
                          }`}
                        >
                          {opt.ram} / {opt.storage}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. Region / Edition Selector */}
              {regionOptions.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B655E]">
                    {t.pdp.selectRegion}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {regionOptions.map((region) => {
                      const isActive = selectedVariant?.region === region;
                      return (
                        <button
                          key={region}
                          type="button"
                          onClick={() => selectVariantByAttribute({ region })}
                          className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? "border-[#C2592B] bg-[#F7EBE4] text-[#9E441E]"
                              : "border-[#E5E0D8] bg-white text-[#1C1917] hover:border-[#C2592B]/60"
                          }`}
                        >
                          {region}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quantity & Desktop/Tablet Action Buttons */}
            <div className="space-y-3 border-t border-[#E5E0D8] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6B655E]">
                    {t.pdp.quantity}
                  </span>
                  <div className="inline-flex items-center rounded-md border border-[#E5E0D8] bg-[#FAF9F7]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="inline-flex h-8 w-8 items-center justify-center text-[#1C1917] hover:text-[#C2592B] disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="min-w-8 text-center text-xs font-bold text-[#1C1917] tabular-nums">
                      {formattedQty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) =>
                          Math.min(Math.max(1, stockQty), q + 1)
                        )
                      }
                      disabled={quantity >= stockQty}
                      aria-label="Increase quantity"
                      className="inline-flex h-8 w-8 items-center justify-center text-[#1C1917] hover:text-[#C2592B] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {stockQty > 0 && (
                  <span className="text-xs font-medium text-[#6B655E]">
                    {formattedStockQty} {t.pdp.unitsLeft}
                  </span>
                )}
              </div>

              {/* Action Row (Hidden on mobile where sticky bar handles primary CTAs, or visible on sm+) */}
              <div className="hidden lg:grid grid-cols-12 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={stockState === "out_of_stock"}
                  onClick={() => handleAddToCart(true)}
                  className="col-span-5 inline-flex h-11 items-center justify-center rounded-md bg-[#C2592B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#9E441E] active:bg-[#853817] disabled:opacity-50 cursor-pointer"
                >
                  {t.pdp.orderNowCod}
                </button>

                <button
                  type="button"
                  disabled={stockState === "out_of_stock"}
                  onClick={() => handleAddToCart(false)}
                  className="col-span-4 inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#1C1917] bg-white px-4 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#1C1917] hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  {justAdded ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {justAdded ? t.productCard.added : t.pdp.addToCart}
                  </span>
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="col-span-3 inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#C2592B] hover:text-[#C2592B]"
                >
                  <MessageCircle className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
                  <span className="truncate">{t.header.whatsapp}</span>
                </a>
              </div>

              {/* Mobile WhatsApp Quick Link inside card */}
              <div className="lg:hidden pt-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B]"
                >
                  <MessageCircle className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
                  <span>{t.pdp.orderWhatsapp}</span>
                </a>
              </div>
            </div>

            {/* Compact Delivery Strip */}
            <div className="flex items-center gap-2.5 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-3 py-2.5 text-xs text-[#6B655E]">
              <Truck className="h-4 w-4 shrink-0 text-[#C2592B]" aria-hidden="true" />
              <span>{t.utility.nationwideDelivery}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Details & Specifications: Desktop Tabs + Mobile Accordions */}
      <section className="mt-6 sm:mt-8">
        {/* Desktop Tabs (md+) */}
        <div className="hidden md:block rounded-lg border border-[#E5E0D8] bg-white">
          <div
            role="tablist"
            aria-label="Product details"
            className="flex border-b border-[#E5E0D8] px-4"
          >
            {(["specs", "description", "policy"] as const).map((tabKey) => {
              const active = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tabKey)}
                  className={`border-b-2 px-4 py-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-[#C2592B] text-[#C2592B]"
                      : "border-transparent text-[#6B655E] hover:text-[#1C1917]"
                  }`}
                >
                  {t.pdp.tabs[tabKey]}
                </button>
              );
            })}
          </div>

          <div className="p-6">
            {activeTab === "specs" && (
              <div className="space-y-6">
                {groupedSpecs.map(({ group, items }) => (
                  <div key={group}>
                    <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#9E441E]">
                      {t.pdp.specGroups[group]}
                    </h3>
                    <div className="overflow-hidden rounded-md border border-[#E5E0D8]">
                      <table className="w-full text-left text-sm">
                        <tbody>
                          {items.map((spec, idx) => (
                            <tr
                              key={`${group}-${idx}`}
                              className={
                                idx % 2 === 0 ? "bg-[#FAF9F7]" : "bg-white"
                              }
                            >
                              <th className="w-1/3 px-4 py-2.5 font-semibold text-[#6B655E]">
                                {lang === "bn" ? spec.label_bn : spec.label_en}
                              </th>
                              <td className="px-4 py-2.5 font-medium text-[#1C1917]">
                                {lang === "bn" ? spec.value_bn : spec.value_en}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "description" && (
              <div className="max-w-3xl space-y-3 text-sm leading-relaxed text-[#1C1917]">
                <p>{displayDesc}</p>
              </div>
            )}

            {activeTab === "policy" && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {t.pdp.policyPoints.map((point) => (
                  <div
                    key={point.title}
                    className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-4"
                  >
                    <h3 className="text-sm font-bold text-[#1C1917]">
                      {point.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#6B655E]">
                      {point.text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Collapsible Accordions (< md) */}
        <div className="md:hidden space-y-2.5">
          {(["specs", "description", "policy"] as const).map((key) => {
            const isOpen = openAccordion === key;
            return (
              <div
                key={key}
                className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenAccordion(isOpen ? null : key)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-[#1C1917] cursor-pointer"
                >
                  <span>{t.pdp.tabs[key]}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#6B655E] transition-transform ${
                      isOpen ? "rotate-180 text-[#C2592B]" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-[#E5E0D8] px-4 py-3.5">
                    {key === "specs" && (
                      <div className="space-y-4">
                        {groupedSpecs.map(({ group, items }) => (
                          <div key={group}>
                            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9E441E]">
                              {t.pdp.specGroups[group]}
                            </p>
                            <div className="overflow-hidden rounded-md border border-[#E5E0D8]">
                              {items.map((spec, idx) => (
                                <div
                                  key={`${group}-${idx}`}
                                  className={`grid grid-cols-5 gap-2 px-3 py-2 text-xs ${
                                    idx % 2 === 0 ? "bg-[#FAF9F7]" : "bg-white"
                                  }`}
                                >
                                  <span className="col-span-2 font-semibold text-[#6B655E]">
                                    {lang === "bn"
                                      ? spec.label_bn
                                      : spec.label_en}
                                  </span>
                                  <span className="col-span-3 font-medium text-[#1C1917]">
                                    {lang === "bn"
                                      ? spec.value_bn
                                      : spec.value_en}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {key === "description" && (
                      <p className="text-xs leading-relaxed text-[#1C1917]">
                        {displayDesc}
                      </p>
                    )}

                    {key === "policy" && (
                      <div className="space-y-3">
                        {t.pdp.policyPoints.map((point) => (
                          <div
                            key={point.title}
                            className="rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-3"
                          >
                            <p className="text-xs font-bold text-[#1C1917]">
                              {point.title}
                            </p>
                            <p className="mt-1 text-[11.5px] leading-relaxed text-[#6B655E]">
                              {point.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Verified Customer Reviews */}
      <ProductReviewsSection
        productId={product.id}
        productSlug={product.slug}
        reviews={reviews}
        averageRating={averageRating}
        totalCount={reviewCount}
        onReviewAdded={handleReviewAdded}
      />

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-8 sm:mt-10">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-xl font-bold tracking-tight text-[#1C1917]">
              {t.pdp.relatedTitle}
            </h2>
            <Link
              href="/shop"
              className="text-xs sm:text-sm font-semibold text-[#C2592B] hover:text-[#9E441E]"
            >
              {t.pdp.viewAll}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                onOrderNotify={setToastMessage}
              />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Buy Bar (lg:hidden) */}
      <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden border-t border-[#E5E0D8] bg-white px-3.5 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2.5">
          <div className="min-w-0 shrink-0">
            <p className="text-[10px] font-medium text-[#6B655E] leading-none">
              {selectedVariant?.storage ?? ""}
            </p>
            <BdtPrice
              amount={displayPrice * quantity}
              className="mt-0.5 text-base font-bold text-[#1C1917]"
            />
          </div>

          <button
            type="button"
            disabled={stockState === "out_of_stock"}
            onClick={() => handleAddToCart(false)}
            aria-label={t.pdp.addToCart}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer disabled:opacity-50 ${
              justAdded
                ? "border-[#C2592B] bg-[#F7EBE4] text-[#9E441E]"
                : "border-[#1C1917] bg-white text-[#1C1917]"
            }`}
          >
            {justAdded ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            disabled={stockState === "out_of_stock"}
            onClick={() => handleAddToCart(true)}
            className="flex h-10 flex-1 items-center justify-center rounded-md bg-[#C2592B] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E] active:bg-[#853817] disabled:opacity-50 cursor-pointer"
          >
            {t.pdp.orderNowCod}
          </button>
        </div>
      </div>

      {/* Action Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 lg:bottom-6 lg:right-6 flex max-w-xs sm:max-w-sm items-center gap-2.5 rounded-lg border border-[#3E3834] bg-[#1C1917] px-3.5 py-2.5 text-xs font-medium text-white"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D97745]" aria-hidden="true" />
          <span className="line-clamp-2 flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-stone-400 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
