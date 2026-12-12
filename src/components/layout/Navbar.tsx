"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Heart,
  MapPin,
  Menu,
  MessageCircle,
  PackageSearch,
  Phone,
  Search,
  ShoppingBag,
  Tag,
  User,
  X,
} from "lucide-react";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useHydrated } from "@/hooks/useHydrated";
import { useWishlist } from "@/hooks/useWishlist";
import { CATEGORIES, toBengaliDigits } from "@/lib/i18n";
import { useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";
import type { CategoryRecord, StoreSettings } from "@/types/store";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageToggle } from "@/components/layout/LanguageToggle";

interface NavbarProps {
  storeSettings?: StoreSettings;
  categories?: CategoryRecord[];
}

export function Navbar({ storeSettings, categories }: NavbarProps) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const { user, profile } = useCustomerAuth();
  const hydrated = useHydrated();
  const items = useCartStore((state) => state.items);
  const { items: wishlistItems } = useWishlist();
  const totalItems = hydrated
    ? items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;
  const formattedCount = lang === "bn" ? toBengaliDigits(totalItems) : String(totalItems);
  const wishlistCount = wishlistItems.length;
  const formattedWishlistCount =
    lang === "bn" ? toBengaliDigits(wishlistCount) : String(wishlistCount);

  const accountFirstName =
    profile?.full_name?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    t.header.account;

  const hotlineRaw = storeSettings?.hotline || "01700-000000";
  const hotlineHref = `tel:+88${hotlineRaw.replace(/\D/g, "")}`;
  const hotlineDisplay =
    lang === "bn" ? toBengaliDigits(hotlineRaw) : hotlineRaw;
  const whatsappUrl = `https://wa.me/${(storeSettings?.whatsapp_number || "8801700000000").replace(/\D/g, "")}`;
  const taglineDisplay = storeSettings
    ? lang === "bn"
      ? storeSettings.tagline_bn
      : storeSettings.tagline_en
    : t.brandTagline;

  const navCategories =
    categories && categories.length > 0
      ? [
          ...categories.map((c) => ({
            slug: c.slug,
            href: `/category/${c.slug}`,
            label: { en: c.name_en, bn: c.name_bn },
          })),
          {
            slug: "all-products",
            href: "/shop",
            label: { en: "All Gadgets", bn: "সকল গ্যাজেট" },
          },
          {
            slug: "brands",
            href: "/#brands",
            label: { en: "Brands", bn: "ব্র্যান্ডসমূহ" },
          },
        ]
      : CATEGORIES;

  const {
    isMobileMenuOpen,
    isMobileSearchOpen,
    closeMobileMenu,
    toggleMobileMenu,
    toggleMobileSearch,
    closeMobileSearch,
    openCartDrawer,
  } = useUIStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isMobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [isMobileSearchOpen]);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMobileMenu();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen, closeMobileMenu]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setNotice(t.header.searchEmptyMessage);
      return;
    }
    closeMobileSearch();
    router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <>
      {/* 1. Desktop Slim Top Utility Bar (lg+) */}
      <div className="hidden lg:block bg-[#141210] border-b border-[#292524] text-[11.5px] text-stone-300">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-1.5">
          <div className="flex items-center gap-4">
            <a
              href={hotlineHref}
              className="inline-flex items-center gap-1.5 font-medium text-stone-200 transition-colors hover:text-[#D97745]"
            >
              <Phone className="h-3 w-3 text-[#D97745]" aria-hidden="true" />
              <span>{t.utility.hotlineLabel}:</span>
              <span className="tabular-nums font-semibold">{hotlineDisplay}</span>
            </a>
            <span className="h-3 w-px bg-[#292524]" aria-hidden="true" />
            <Link
              href="/about#showroom"
              className="inline-flex items-center gap-1.5 text-stone-300 transition-colors hover:text-white"
            >
              <MapPin className="h-3 w-3 text-[#D97745]" aria-hidden="true" />
              <span>{t.utility.storeLocation}</span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/track-order"
              className="inline-flex items-center gap-1.5 text-stone-300 transition-colors hover:text-white"
            >
              <PackageSearch className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
              <span>{t.utility.trackOrder}</span>
            </Link>
            <Link
              href="/offers"
              className="inline-flex items-center gap-1.5 font-medium text-[#D97745] transition-colors hover:text-amber-300"
            >
              <Tag className="h-3 w-3" aria-hidden="true" />
              <span>{t.utility.offers}</span>
            </Link>
            <span className="h-3 w-px bg-[#292524]" aria-hidden="true" />
            <LanguageToggle tone="dark" />
          </div>
        </div>
      </div>

      {/* 2. Main Sticky Retail Header (#1C1917 Matte Warm Espresso) */}
      <header className="sticky top-0 z-40">
        {/* Desktop Main Bar */}
        <div className="hidden lg:block bg-[#1C1917] text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-7 px-6 py-2.5">
            <Link href="/" className="group shrink-0 focus:outline-none">
              <BrandLogo variant="dark-bg" tagline={taglineDisplay} priority />
            </Link>

            {/* Wide Crisp White Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="relative flex flex-1 max-w-2xl items-center"
              role="search"
            >
              <Search
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6B655E]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={t.header.searchPlaceholder}
                aria-label={t.header.searchLabel}
                className="h-10 w-full rounded-lg border border-[#3E3834] bg-white pl-10 pr-24 text-sm text-[#1C1917] placeholder:text-[#6B655E]/80 focus:border-[#C2592B] focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 inline-flex h-7 items-center justify-center rounded-md bg-[#C2592B] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E] cursor-pointer"
              >
                {t.header.searchLabel}
              </button>
            </form>

            {/* Right Actions: WhatsApp, Account & Cart */}
            <div className="flex shrink-0 items-center gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#3E3834] bg-[#292524] px-3 text-xs font-semibold text-stone-100 transition-colors hover:border-[#C2592B] hover:text-white"
              >
                <MessageCircle className="h-4 w-4 text-[#D97745]" aria-hidden="true" />
                <span>{t.header.whatsapp}</span>
              </a>

              <Link
                href={user ? "/account" : "/account/login"}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#3E3834] bg-[#292524] px-3 text-xs font-semibold text-stone-100 transition-colors hover:border-[#C2592B] hover:text-white max-w-[130px]"
              >
                <User className="h-4 w-4 shrink-0 text-[#D97745]" aria-hidden="true" />
                <span className="truncate">
                  {user ? accountFirstName : t.header.signIn}
                </span>
              </Link>

              <Link
                href="/wishlist"
                aria-label={`${t.wishlist.title} (${formattedWishlistCount})`}
                title={t.wishlist.title}
                className="relative inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#3E3834] bg-[#292524] px-2.5 text-xs font-semibold text-stone-100 transition-colors hover:border-[#C2592B] hover:text-white"
              >
                <Heart className="h-4 w-4 text-[#D97745]" aria-hidden="true" />
                {wishlistCount > 0 && (
                  <span className="inline-flex min-w-4.5 items-center justify-center rounded bg-[#C2592B] px-1 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                    {formattedWishlistCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={openCartDrawer}
                className="relative inline-flex h-10 items-center gap-2 rounded-lg border border-[#3E3834] bg-[#292524] px-3.5 text-xs font-semibold text-white transition-colors hover:border-[#C2592B] cursor-pointer"
                aria-label={`${t.header.cart} (${formattedCount})`}
              >
                <ShoppingBag className="h-4 w-4 text-[#D97745]" aria-hidden="true" />
                <span>{t.header.cart}</span>
                <span className="inline-flex min-w-5 items-center justify-center rounded-md bg-[#C2592B] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white tabular-nums">
                  {formattedCount}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* 3. Desktop Clean White Category Bar */}
        <nav
          aria-label="Primary categories"
          className="hidden lg:block border-b border-[#E5E0D8] bg-white"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
            <ul className="flex items-center gap-1 overflow-x-auto">
              {navCategories.map((category) => (
                <li key={category.slug} className="shrink-0">
                  <Link
                    href={category.href}
                    className="inline-flex items-center border-b-2 border-transparent px-3.5 py-2.5 text-[13px] font-semibold text-[#1C1917]/85 transition-colors hover:border-[#C2592B] hover:text-[#C2592B]"
                  >
                    {category.label[lang]}
                  </Link>
                </li>
              ))}
            </ul>
            <span className="text-[11.5px] font-medium text-[#6B655E]">
              {t.utility.emiNote}
            </span>
          </div>
        </nav>

        {/* Mobile Compact Matte Espresso Top Bar (below lg) */}
        <div className="flex lg:hidden items-center justify-between gap-2 bg-[#1C1917] px-3.5 py-2.5 text-white border-b border-[#292524]">
          <button
            type="button"
            onClick={toggleMobileMenu}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? t.header.closeMenu : t.header.openMenu}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3E3834] bg-[#292524] text-stone-100 transition-colors hover:border-[#C2592B] cursor-pointer"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <Link href="/" className="min-w-0">
            <BrandLogo variant="dark-bg" compact priority />
          </Link>

          <div className="flex shrink-0 items-center gap-1.5">
            <LanguageToggle compact tone="dark" />
            <button
              type="button"
              onClick={toggleMobileSearch}
              aria-expanded={isMobileSearchOpen}
              aria-label={isMobileSearchOpen ? t.header.closeSearch : t.header.openSearch}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                isMobileSearchOpen
                  ? "border-[#C2592B] bg-[#C2592B] text-white"
                  : "border-[#3E3834] bg-[#292524] text-stone-100 hover:border-[#C2592B]"
              }`}
            >
              {isMobileSearchOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Expandable Mobile Search Bar */}
        {isMobileSearchOpen && (
          <div className="lg:hidden border-b border-[#E5E0D8] bg-white px-3.5 py-2.5">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2" role="search">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B655E]"
                  aria-hidden="true"
                />
                <input
                  ref={mobileSearchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={t.header.searchPlaceholder}
                  aria-label={t.header.searchLabel}
                  className="h-9.5 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#6B655E]/75 focus:border-[#C2592B] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-9.5 shrink-0 rounded-md bg-[#C2592B] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E] cursor-pointer"
              >
                {t.header.searchLabel}
              </button>
              <button
                type="button"
                onClick={closeMobileSearch}
                aria-label={t.header.closeSearch}
                className="inline-flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-md border border-[#E5E0D8] text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        )}

        {/* Lightweight Inline Status Feedback Banner */}
        {notice && (
          <div className="border-b border-[#C2592B]/20 bg-[#F7EBE4] px-4 py-2 text-center text-xs font-medium text-[#9E441E]">
            <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="rounded p-0.5 hover:bg-[#C2592B]/10 cursor-pointer"
                aria-label="Dismiss message"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Slide-Over Category Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          isMobileMenuOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!isMobileMenuOpen}
      >
        <div
          onClick={closeMobileMenu}
          className="absolute inset-0 bg-[#1C1917]/50"
        />

        <aside
          aria-label={t.header.menuTitle}
          className={`relative flex h-full w-80 max-w-[85vw] flex-col border-r border-[#E5E0D8] bg-white transition-transform duration-250 ease-out ${
            isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between bg-[#1C1917] px-4 py-3.5 text-white">
            <BrandLogo variant="dark-bg" compact tagline={taglineDisplay} />
            <button
              type="button"
              onClick={closeMobileMenu}
              aria-label={t.header.closeMenu}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#3E3834] text-stone-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B655E]">
              {t.header.menuTitle}
            </p>
            <ul className="space-y-1">
              {navCategories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={category.href}
                    onClick={closeMobileMenu}
                    className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F7EBE4] hover:text-[#9E441E]"
                  >
                    <span>{category.label[lang]}</span>
                    <ChevronRight className="h-4 w-4 text-[#6B655E]" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="my-4 border-t border-[#E5E0D8]" />

            <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B655E]">
              {t.header.quickActions}
            </p>
            <div className="space-y-1">
              <Link
                href={user ? "/account" : "/account/login"}
                onClick={closeMobileMenu}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#1C1917] bg-[#FAF9F7] border border-[#E5E0D8]"
              >
                <User className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
                <span className="truncate">
                  {user ? `${t.header.myAccount} (${accountFirstName})` : t.header.signIn}
                </span>
              </Link>
              <Link
                href="/wishlist"
                onClick={closeMobileMenu}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#FAF9F7]"
              >
                <span className="flex items-center gap-2.5">
                  <Heart className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
                  <span>{t.wishlist.title}</span>
                </span>
                {wishlistCount > 0 && (
                  <span className="rounded bg-[#F7EBE4] px-1.5 py-0.5 text-[11px] font-bold text-[#9E441E] tabular-nums">
                    {formattedWishlistCount}
                  </span>
                )}
              </Link>
              <Link
                href="/track-order"
                onClick={closeMobileMenu}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#FAF9F7]"
              >
                <PackageSearch className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
                <span>{t.utility.trackOrder}</span>
              </Link>
              <Link
                href="/offers"
                onClick={closeMobileMenu}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#FAF9F7]"
              >
                <Tag className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
                <span>{t.utility.offers}</span>
              </Link>
              <a
                href={hotlineHref}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#FAF9F7]"
              >
                <Phone className="h-4 w-4 text-[#C2592B]" aria-hidden="true" />
                <span>
                  {t.utility.hotlineLabel}: {hotlineDisplay}
                </span>
              </a>
            </div>
          </div>

          <div className="border-t border-[#E5E0D8] bg-[#FAF9F7] p-4">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C2592B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9E441E]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t.header.whatsapp}</span>
            </a>
          </div>
        </aside>
      </div>
    </>
  );
}
