"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, CreditCard, Headphones } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { HeroBannerRecord } from "@/types/store";
import { BdtPrice } from "@/components/ui/BdtPrice";

interface HeroBentoProps {
  banners?: HeroBannerRecord[];
}

export function HeroBento({ banners }: HeroBentoProps) {
  const { lang, t } = useLanguage();

  const dbSlides = banners?.filter((b) => b.slot === "hero_slide") ?? [];
  const dbPromoTop = banners?.find((b) => b.slot === "promo_top");
  const dbPromoBottom = banners?.find((b) => b.slot === "promo_bottom");

  const slides =
    dbSlides.length > 0
      ? dbSlides.map((b) => ({
          id: b.id,
          badge: lang === "bn" ? b.badge_bn : b.badge_en,
          title: lang === "bn" ? b.title_bn : b.title_en,
          subtitle: lang === "bn" ? b.subtitle_bn : b.subtitle_en,
          price: Number(b.price_label_en) || 0,
          ctaLabel: lang === "bn" ? b.cta_label_bn : b.cta_label_en,
          href: b.cta_href,
          image: b.image_url,
          accentTag: t.hero.slides[0]?.accentTag ?? "0% EMI Available",
        }))
      : t.hero.slides;

  const promos = [
    dbPromoTop
      ? {
          id: dbPromoTop.id,
          eyebrow: lang === "bn" ? dbPromoTop.badge_bn : dbPromoTop.badge_en,
          title: lang === "bn" ? dbPromoTop.title_bn : dbPromoTop.title_en,
          subtitle:
            lang === "bn" ? dbPromoTop.subtitle_bn : dbPromoTop.subtitle_en,
          cta: lang === "bn" ? dbPromoTop.cta_label_bn : dbPromoTop.cta_label_en,
          href: dbPromoTop.cta_href,
          image: dbPromoTop.image_url,
        }
      : t.hero.promos[0],
    dbPromoBottom
      ? {
          id: dbPromoBottom.id,
          eyebrow:
            lang === "bn" ? dbPromoBottom.badge_bn : dbPromoBottom.badge_en,
          title:
            lang === "bn" ? dbPromoBottom.title_bn : dbPromoBottom.title_en,
          subtitle:
            lang === "bn"
              ? dbPromoBottom.subtitle_bn
              : dbPromoBottom.subtitle_en,
          cta:
            lang === "bn"
              ? dbPromoBottom.cta_label_bn
              : dbPromoBottom.cta_label_en,
          href: dbPromoBottom.cta_href,
          image: dbPromoBottom.image_url,
        }
      : t.hero.promos[1],
  ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  const currentSlide = slides[activeIndex] ?? slides[0];

  return (
    <section aria-label="Featured offers" className="mx-auto max-w-7xl px-3.5 pt-3 sm:px-6 sm:pt-4">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-4">
        {/* Main 8-Column Interactive Hero Slider */}
        <div
          className="relative overflow-hidden rounded-lg border border-[#292524] bg-[#1C1917] text-white lg:col-span-8"
          onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            if (touchStartX === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX;
            const diff = touchStartX - endX;
            if (Math.abs(diff) > 40) {
              if (diff > 0) goNext();
              else goPrev();
            }
            setTouchStartX(null);
          }}
        >
          <div className="relative flex min-h-[250px] sm:min-h-[320px] lg:min-h-[360px] flex-col justify-between p-5 sm:p-8 lg:p-9">
            <div className="pointer-events-none absolute inset-0">
              <Image
                src={currentSlide.image}
                alt={currentSlide.title}
                fill
                unoptimized
                priority
                className="object-cover object-right opacity-85 sm:opacity-95"
              />
              <div
                className="absolute inset-0 bg-[#1C1917]/40 sm:bg-transparent sm:bg-gradient-to-r sm:from-[#1C1917] sm:via-[#1C1917]/85 sm:to-[#1C1917]/15"
                aria-hidden="true"
              />
            </div>

            <div className="relative z-10 max-w-md space-y-2.5 sm:space-y-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md border border-[#C2592B]/40 bg-[#C2592B]/20 px-2.5 py-0.5 text-[10.5px] sm:text-xs font-semibold text-[#F4B89A]">
                  {currentSlide.badge}
                </span>
                <span className="hidden sm:inline-flex items-center rounded-md border border-[#3E3834] bg-[#292524] px-2 py-0.5 text-[10.5px] font-medium text-stone-300">
                  {currentSlide.accentTag}
                </span>
              </div>

              <h1 className="text-xl font-bold tracking-tight text-white sm:text-3xl lg:text-[2.1rem] leading-tight">
                {currentSlide.title}
              </h1>

              <p className="line-clamp-2 text-xs leading-relaxed text-stone-300 sm:text-sm max-w-sm">
                {currentSlide.subtitle}
              </p>
            </div>

            <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 sm:gap-4">
                <Link
                  href={currentSlide.href}
                  className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-md bg-[#C2592B] px-4 sm:px-5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9E441E] active:bg-[#853817]"
                >
                  <span>{t.hero.shopNow}</span>
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                </Link>

                {currentSlide.price > 0 && (
                  <div className="flex flex-col">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-stone-400">
                      {t.hero.startingAt}
                    </span>
                    <BdtPrice
                      amount={currentSlide.price}
                      className="text-sm sm:text-lg font-bold text-[#F4B89A]"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5" role="tablist" aria-label="Hero slides">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    aria-label={`Slide ${idx + 1}: ${slide.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === activeIndex
                        ? "w-6 bg-[#C2592B]"
                        : "w-2 bg-stone-600 hover:bg-stone-400"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="hidden sm:flex absolute right-4 top-4 z-10 items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous slide"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#3E3834] bg-[#292524] text-stone-200 transition-colors hover:border-[#C2592B] hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next slide"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#3E3834] bg-[#292524] text-stone-200 transition-colors hover:border-[#C2592B] hover:text-white cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* 4-Column Stacked Promo Banners */}
        <div className="grid grid-cols-2 gap-2.5 lg:col-span-4 lg:grid-cols-1 lg:gap-3.5">
          <Link
            href={promos[0].href}
            className="group relative flex flex-col justify-between overflow-hidden rounded-lg border border-[#292524] bg-[#1C1917] p-3.5 sm:p-5 text-white transition-colors hover:border-[#C2592B]/60"
          >
            <Image
              src={promos[0].image}
              alt={promos[0].title}
              fill
              unoptimized
              className="pointer-events-none object-cover object-right opacity-35 sm:opacity-45 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="relative z-10 space-y-1 sm:space-y-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#D97745]">
                <CreditCard className="h-3 w-3" aria-hidden="true" />
                {promos[0].eyebrow}
              </span>
              <h2 className="text-xs sm:text-base font-bold leading-snug text-white">
                {promos[0].title}
              </h2>
              <p className="hidden sm:block line-clamp-2 text-xs text-stone-300 max-w-[230px]">
                {promos[0].subtitle}
              </p>
            </div>
            <span className="relative z-10 mt-3 inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#F4B89A] group-hover:underline">
              <span>{promos[0].cta}</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href={promos[1].href}
            className="group relative flex flex-col justify-between overflow-hidden rounded-lg border border-[#E5E0D8] bg-white p-3.5 sm:p-5 text-[#1C1917] transition-colors hover:border-[#C2592B]/50"
          >
            <Image
              src={promos[1].image}
              alt={promos[1].title}
              fill
              unoptimized
              className="pointer-events-none object-cover object-right opacity-45 sm:opacity-65 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="relative z-10 space-y-1 sm:space-y-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#C2592B]">
                <Headphones className="h-3 w-3" aria-hidden="true" />
                {promos[1].eyebrow}
              </span>
              <h2 className="text-xs sm:text-base font-bold leading-snug text-[#1C1917]">
                {promos[1].title}
              </h2>
              <p className="hidden sm:block line-clamp-2 text-xs text-[#6B655E] max-w-[230px]">
                {promos[1].subtitle}
              </p>
            </div>
            <span className="relative z-10 mt-3 inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#C2592B] group-hover:underline">
              <span>{promos[1].cta}</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
