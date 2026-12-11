"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid2X2, Home, MessageCircle, Search, ShoppingBag } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useHydrated } from "@/hooks/useHydrated";
import { toBengaliDigits } from "@/lib/i18n";
import { useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { lang, t } = useLanguage();
  const hydrated = useHydrated();
  const items = useCartStore((state) => state.items);
  const totalItems = hydrated
    ? items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;
  const formattedCount = lang === "bn" ? toBengaliDigits(totalItems) : String(totalItems);

  const {
    activeMobileTab,
    isMobileMenuOpen,
    isMobileSearchOpen,
    isCartDrawerOpen,
    setActiveMobileTab,
    openMobileMenu,
    closeMobileMenu,
    toggleMobileSearch,
    closeMobileSearch,
    openCartDrawer,
  } = useUIStore();

  // PDP, Checkout, and Admin routes provide their own navigation / buy bars
  if (
    pathname?.startsWith("/product/") ||
    pathname === "/checkout" ||
    pathname?.startsWith("/admin")
  ) {
    return null;
  }

  const isHomeActive =
    activeMobileTab === "home" &&
    !isMobileMenuOpen &&
    !isMobileSearchOpen &&
    !isCartDrawerOpen;
  const isCategoriesActive = isMobileMenuOpen || activeMobileTab === "categories";
  const isSearchActive = isMobileSearchOpen || activeMobileTab === "search";
  const isCartActive =
    isCartDrawerOpen ||
    (activeMobileTab === "cart" && !isMobileMenuOpen && !isMobileSearchOpen);

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 lg:hidden border-t border-[#E5E0D8] bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid h-15 grid-cols-5 items-center">
        {/* Home */}
        <Link
          href="/"
          onClick={() => {
            closeMobileMenu();
            closeMobileSearch();
            setActiveMobileTab("home");
          }}
          className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            isHomeActive ? "text-[#C2592B]" : "text-[#6B655E] hover:text-[#1C1917]"
          }`}
        >
          {isHomeActive && (
            <span className="absolute top-0 h-0.5 w-10 bg-[#C2592B]" aria-hidden="true" />
          )}
          <Home className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="truncate max-w-[64px]">{t.mobileNav.home}</span>
        </Link>

        {/* Categories */}
        <button
          type="button"
          onClick={() => {
            if (isMobileMenuOpen) {
              closeMobileMenu();
            } else {
              openMobileMenu();
            }
          }}
          className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            isCategoriesActive ? "text-[#C2592B]" : "text-[#6B655E] hover:text-[#1C1917]"
          }`}
        >
          {isCategoriesActive && (
            <span className="absolute top-0 h-0.5 w-10 bg-[#C2592B]" aria-hidden="true" />
          )}
          <Grid2X2 className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="truncate max-w-[68px]">{t.mobileNav.categories}</span>
        </button>

        {/* Search */}
        <button
          type="button"
          onClick={toggleMobileSearch}
          className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            isSearchActive ? "text-[#C2592B]" : "text-[#6B655E] hover:text-[#1C1917]"
          }`}
        >
          {isSearchActive && (
            <span className="absolute top-0 h-0.5 w-10 bg-[#C2592B]" aria-hidden="true" />
          )}
          <Search className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="truncate max-w-[64px]">{t.mobileNav.search}</span>
        </button>

        {/* Cart */}
        <button
          type="button"
          onClick={openCartDrawer}
          className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            isCartActive ? "text-[#C2592B]" : "text-[#6B655E] hover:text-[#1C1917]"
          }`}
        >
          {isCartActive && (
            <span className="absolute top-0 h-0.5 w-10 bg-[#C2592B]" aria-hidden="true" />
          )}
          <div className="relative">
            <ShoppingBag className="h-4.5 w-4.5" aria-hidden="true" />
            <span className="absolute -right-2.5 -top-1.5 inline-flex min-w-4 items-center justify-center rounded-md bg-[#C2592B] px-1 py-0.5 text-[9.5px] font-bold leading-none text-white tabular-nums">
              {formattedCount}
            </span>
          </div>
          <span className="truncate max-w-[64px]">{t.mobileNav.cart}</span>
        </button>

        {/* WhatsApp */}
        <a
          href="https://wa.me/8801700000000"
          target="_blank"
          rel="noopener noreferrer"
          className="relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#6B655E] transition-colors hover:text-[#C2592B]"
        >
          <MessageCircle className="h-4.5 w-4.5 text-[#C2592B]" aria-hidden="true" />
          <span className="truncate max-w-[68px]">{t.mobileNav.whatsapp}</span>
        </a>
      </div>
    </nav>
  );
}
