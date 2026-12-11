"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BatteryCharging,
  CheckCircle2,
  CreditCard,
  Headphones,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Speaker,
  Tablet,
  Truck,
  Watch,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { getBrands, getProducts } from "@/lib/dataService";
import type { BrandRecord, HeroBannerRecord, Product } from "@/types/store";
import { HeroBento } from "@/components/home/HeroBento";
import { FlashDealsSection } from "@/components/home/FlashDealsSection";
import { ProductCard } from "@/components/product/ProductCard";

const CATEGORY_ICONS = {
  smartphones: Smartphone,
  tablets: Tablet,
  smartwatches: Watch,
  earbuds: Headphones,
  chargers: PlugZap,
  "power-banks": BatteryCharging,
  speakers: Speaker,
  "pre-owned": RefreshCw,
} as const;

const TRUST_ICONS = {
  authentic: BadgeCheck,
  warranty: ShieldCheck,
  cod: Truck,
  emi: CreditCard,
} as const;

function BrandWordmark({ brandSlug }: { brandSlug: string }) {
  switch (brandSlug) {
    case "apple":
      return (
        <span className="text-sm sm:text-base font-bold tracking-tight text-[#1C1917]">
          Apple
        </span>
      );
    case "samsung":
      return (
        <span className="text-xs sm:text-sm font-extrabold tracking-[0.14em] uppercase text-[#1C1917]">
          SAMSUNG
        </span>
      );
    case "google":
      return (
        <span className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917]">
          Google
        </span>
      );
    case "oneplus":
      return (
        <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold tracking-tight text-[#1C1917]">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] border border-[#1C1917] text-[10px] font-extrabold leading-none">
            1+
          </span>
          <span>OnePlus</span>
        </span>
      );
    case "xiaomi":
      return (
        <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold tracking-tight text-[#1C1917]">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] bg-[#1C1917] text-[9px] font-bold text-white leading-none">
            mi
          </span>
          <span>Xiaomi</span>
        </span>
      );
    case "nothing":
      return (
        <span className="text-xs sm:text-sm font-semibold tracking-[0.18em] uppercase text-[#1C1917]">
          NOTHING
        </span>
      );
    case "sony":
      return (
        <span className="text-sm sm:text-base font-bold tracking-[0.2em] uppercase text-[#1C1917]">
          SONY
        </span>
      );
    default:
      return (
        <span className="text-xs sm:text-sm font-extrabold tracking-[0.16em] uppercase text-[#1C1917]">
          ANKER
        </span>
      );
  }
}

interface HomeStorefrontProps {
  initialProducts?: Product[];
  initialBrands?: BrandRecord[];
  initialBanners?: HeroBannerRecord[];
}

export function HomeStorefront({
  initialProducts,
  initialBrands,
  initialBanners,
}: HomeStorefrontProps) {
  const { lang, t } = useLanguage();
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [selectedWearableTab, setSelectedWearableTab] = useState<string>("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const allProducts = initialProducts ?? getProducts();
  const brands = initialBrands ?? getBrands();

  const smartphones = allProducts.filter((p) => p.category_slug === "smartphones");
  const filteredSmartphones =
    selectedBrand === "all"
      ? smartphones
      : smartphones.filter((p) => p.brand_slug === selectedBrand);

  const nonSmartphoneProducts = allProducts.filter(
    (p) => p.category_slug !== "smartphones"
  );
  const filteredNonSmartphones =
    selectedWearableTab === "all"
      ? nonSmartphoneProducts
      : nonSmartphoneProducts.filter(
          (p) => p.category_slug === selectedWearableTab
        );

  return (
    <div className="space-y-6 sm:space-y-8 pb-10">
      {/* 1. Hero Bento Section */}
      <HeroBento banners={initialBanners} />

      {/* 2. Slim Trust Strip */}
      <section aria-label="Store guarantees" className="mx-auto max-w-7xl px-3.5 sm:px-6">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4 rounded-lg border border-[#E5E0D8] bg-white p-3 sm:p-4">
          {t.trustStrip.map((item) => {
            const Icon = TRUST_ICONS[item.id as keyof typeof TRUST_ICONS] ?? BadgeCheck;
            return (
              <div
                key={item.id}
                className="flex items-start sm:items-center gap-2.5 sm:gap-3 rounded-md p-1.5 sm:p-1"
              >
                <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-md border border-[#C2592B]/20 bg-[#F7EBE4] text-[#9E441E]">
                  <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#1C1917] leading-tight">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[10.5px] sm:text-xs text-[#6B655E] leading-snug line-clamp-2">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Categories */}
      <section
        id="featured-categories"
        className="mx-auto max-w-7xl px-3.5 sm:px-6 scroll-mt-28"
      >
        <div className="flex items-end justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base sm:text-xl font-bold tracking-tight text-[#1C1917]">
              {t.categoriesSection.title}
            </h2>
            <p className="text-xs text-[#6B655E]">{t.categoriesSection.subtitle}</p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#C2592B] hover:text-[#9E441E] shrink-0"
          >
            <span>{t.categoriesSection.viewAll}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="no-scrollbar flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-1 lg:grid lg:grid-cols-8 lg:gap-3 lg:overflow-visible">
          {t.categoriesSection.items.map((cat) => {
            const Icon =
              CATEGORY_ICONS[cat.slug as keyof typeof CATEGORY_ICONS] ?? Smartphone;
            return (
              <Link
                key={cat.slug}
                href={cat.href}
                className="group snap-start shrink-0 w-[108px] sm:w-[120px] lg:w-auto flex flex-col items-center justify-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-2.5 py-3.5 text-center transition-colors hover:border-[#C2592B]/60"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#FAF9F7] border border-[#E5E0D8]/70 text-[#1C1917] transition-colors group-hover:bg-[#F7EBE4] group-hover:text-[#9E441E]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 w-full">
                  <p className="truncate text-xs font-bold text-[#1C1917] group-hover:text-[#C2592B]">
                    {cat.name}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] font-medium text-[#6B655E]">
                    {cat.count}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Flash Deals */}
      <FlashDealsSection
        products={allProducts}
        onOrderNotify={setToastMessage}
      />

      {/* 5. Featured Smartphones */}
      <section
        id="smartphones"
        className="mx-auto max-w-7xl px-3.5 sm:px-6 scroll-mt-28"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-3.5">
          <div className="flex items-end justify-between gap-2 sm:block">
            <div>
              <h2 className="text-base sm:text-xl font-bold tracking-tight text-[#1C1917]">
                {t.smartphonesSection.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#6B655E]">
                {t.smartphonesSection.subtitle}
              </p>
            </div>
            <Link
              href="/category/smartphones"
              className="sm:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#C2592B] shrink-0"
            >
              <span>{t.categoriesSection.viewAll}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="tablist"
              aria-label="Filter smartphones by brand"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
            >
              {t.smartphonesSection.tabs.map((tab) => {
                const isActive = selectedBrand === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedBrand(tab.id)}
                    className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? "border-[#1C1917] bg-[#1C1917] text-white"
                        : "border-[#E5E0D8] bg-white text-[#6B655E] hover:border-[#C2592B] hover:text-[#C2592B]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <Link
              href="/category/smartphones"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#C2592B] hover:text-[#9E441E] shrink-0 ml-2"
            >
              <span>{t.categoriesSection.viewAll}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filteredSmartphones.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOrderNotify={setToastMessage}
            />
          ))}
        </div>
      </section>

      {/* 6. Smartwatches, Audio & Accessories */}
      <section
        id="audio-wearables"
        className="mx-auto max-w-7xl px-3.5 sm:px-6 scroll-mt-28"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-3.5">
          <div className="flex items-end justify-between gap-2 sm:block">
            <div>
              <h2 className="text-base sm:text-xl font-bold tracking-tight text-[#1C1917]">
                {t.audioWearablesSection.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#6B655E]">
                {t.audioWearablesSection.subtitle}
              </p>
            </div>
            <Link
              href="/shop"
              className="sm:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#C2592B] shrink-0"
            >
              <span>{t.audioWearablesSection.viewAll}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="tablist"
              aria-label="Filter wearables, audio and accessories"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
            >
              {t.audioWearablesSection.tabs.map((tab) => {
                const isActive = selectedWearableTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedWearableTab(tab.id)}
                    className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? "border-[#C2592B] bg-[#C2592B] text-white"
                        : "border-[#E5E0D8] bg-white text-[#6B655E] hover:border-[#C2592B] hover:text-[#C2592B]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <Link
              href="/shop"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#C2592B] hover:text-[#9E441E] shrink-0 ml-2"
            >
              <span>{t.audioWearablesSection.viewAll}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          {filteredNonSmartphones.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOrderNotify={setToastMessage}
            />
          ))}
        </div>
      </section>

      {/* 7. Shop by Brand Strip */}
      <section id="brands" className="mx-auto max-w-7xl px-3.5 sm:px-6 scroll-mt-28">
        <div className="mb-3 flex items-end justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-xl font-bold tracking-tight text-[#1C1917]">
              {t.brandsSection.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#6B655E]">
              {t.brandsSection.subtitle}
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#C2592B] hover:text-[#9E441E] shrink-0"
          >
            <span>{t.categoriesSection.viewAll}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="no-scrollbar flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-1 lg:grid lg:grid-cols-8 lg:gap-3 lg:overflow-visible">
          {brands.map((brand) => (
            <Link
              key={brand.slug}
              href={`/shop?brand=${brand.slug}`}
              className="group snap-start shrink-0 w-[124px] lg:w-auto flex flex-col items-center justify-center gap-1 rounded-lg border border-[#E5E0D8] bg-white px-3 py-4 text-center transition-colors hover:border-[#C2592B]"
            >
              <BrandWordmark brandSlug={brand.slug} />
              <span className="text-[10.5px] text-[#6B655E] truncate max-w-full group-hover:text-[#C2592B]">
                {lang === "bn" ? brand.tagline_bn : brand.tagline_en}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 8. Storefront Policy & Trust Strip */}
      <section
        id="storefront-policy"
        className="mx-auto max-w-7xl px-3.5 sm:px-6 scroll-mt-28"
      >
        <div className="rounded-lg border border-[#E5E0D8] bg-white p-5 sm:p-7">
          <div className="max-w-2xl space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#C2592B]/20 bg-[#F7EBE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#9E441E]">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              {t.policySection.badge}
            </span>
            <h2 className="text-base sm:text-xl font-bold tracking-tight text-[#1C1917]">
              {t.policySection.title}
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-[#6B655E]">
              {t.policySection.subtitle}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
            {t.policySection.cards.map((card) => (
              <div
                key={card.id}
                className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] p-4"
              >
                <div className="flex items-center gap-2 text-[#1C1917]">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#C2592B]"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-bold">{card.title}</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#6B655E]">
                  {card.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cart / Order Action Toast */}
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
