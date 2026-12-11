"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useHydrated } from "@/hooks/useHydrated";
import { toBengaliDigits } from "@/lib/i18n";
import { useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";
import { BdtPrice } from "@/components/ui/BdtPrice";

export function CartDrawer() {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const hydrated = useHydrated();
  const { items, updateQuantity, removeItem } = useCartStore();
  const { isCartDrawerOpen, closeCartDrawer } = useUIStore();

  useEffect(() => {
    if (!isCartDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeCartDrawer();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCartDrawerOpen, closeCartDrawer]);

  const activeItems = hydrated ? items : [];
  const totalQuantity = activeItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = activeItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const totalSavings = activeItems.reduce(
    (sum, item) =>
      sum + Math.max(0, item.regularPrice - item.price) * item.quantity,
    0
  );

  const formattedQty =
    lang === "bn" ? toBengaliDigits(totalQuantity) : String(totalQuantity);

  const handleCheckout = () => {
    closeCartDrawer();
    router.push("/checkout");
  };

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        isCartDrawerOpen
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0"
      }`}
      aria-hidden={!isCartDrawerOpen}
    >
      {/* Matte Espresso Backdrop */}
      <div
        onClick={closeCartDrawer}
        className="absolute inset-0 bg-[#1C1917]/50"
      />

      {/* Slide-Over Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.cartDrawer.title}
        className={`absolute inset-y-0 right-0 flex w-full sm:max-w-[420px] flex-col border-l border-[#E5E0D8] bg-white transition-transform duration-250 ease-out ${
          isCartDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E0D8] bg-[#1C1917] px-4 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4.5 w-4.5 text-[#D97745]" aria-hidden="true" />
            <h2 className="text-sm font-bold tracking-tight">
              {t.cartDrawer.title}
            </h2>
            <span className="rounded bg-[#292524] px-2 py-0.5 text-[11px] font-semibold text-stone-200 tabular-nums">
              {formattedQty}{" "}
              {totalQuantity === 1
                ? t.cartDrawer.itemCount
                : t.cartDrawer.itemsCount}
            </span>
          </div>

          <button
            type="button"
            onClick={closeCartDrawer}
            aria-label="Close cart drawer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#3E3834] text-stone-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {activeItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <span className="flex h-14 w-14 items-center justify-center rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] text-[#6B655E]">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-4 text-sm font-bold text-[#1C1917]">
                {t.cartDrawer.emptyTitle}
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#6B655E]">
                {t.cartDrawer.emptySubtitle}
              </p>
              <Link
                href="/shop"
                onClick={closeCartDrawer}
                className="mt-5 inline-flex h-9 items-center rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white hover:bg-[#9E441E]"
              >
                {t.cartDrawer.browseBtn}
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {activeItems.map((item) => {
                const displayName = lang === "bn" ? item.name_bn : item.name_en;
                const itemQtyLabel =
                  lang === "bn"
                    ? toBengaliDigits(item.quantity)
                    : String(item.quantity);
                const lineSavings =
                  Math.max(0, item.regularPrice - item.price) * item.quantity;

                return (
                  <li
                    key={item.id}
                    className="flex gap-3 rounded-lg border border-[#E5E0D8] bg-white p-3"
                  >
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={closeCartDrawer}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-1.5"
                    >
                      <Image
                        src={item.image}
                        alt={displayName}
                        width={80}
                        height={80}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/product/${item.slug}`}
                            onClick={closeCartDrawer}
                            className="line-clamp-2 text-xs font-bold text-[#1C1917] hover:text-[#C2592B] leading-snug"
                          >
                            {displayName}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={t.cartDrawer.removeItem}
                            className="shrink-0 rounded p-1 text-[#6B655E] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        {item.variantLabel && (
                          <p className="mt-0.5 truncate text-[11px] text-[#6B655E]">
                            {item.variantLabel}
                          </p>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        {/* Stepper */}
                        <div className="inline-flex items-center rounded-md border border-[#E5E0D8] bg-[#FAF9F7]">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="inline-flex h-7 w-7 items-center justify-center text-[#1C1917] hover:text-[#C2592B] cursor-pointer"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="min-w-6 text-center text-xs font-bold text-[#1C1917] tabular-nums">
                            {itemQtyLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="inline-flex h-7 w-7 items-center justify-center text-[#1C1917] hover:text-[#C2592B] cursor-pointer"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>

                        {/* Line Price */}
                        <div className="text-right">
                          <BdtPrice
                            amount={item.price * item.quantity}
                            className="text-sm font-bold text-[#1C1917]"
                          />
                          {lineSavings > 0 && (
                            <p className="text-[10px] font-medium text-[#9E441E]">
                              -{<BdtPrice amount={lineSavings} symbolClassName="text-[9.5px]" />}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Totals & Actions */}
        {activeItems.length > 0 && (
          <div className="border-t border-[#E5E0D8] bg-[#FAF9F7] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-3">
            {totalSavings > 0 && (
              <div className="flex items-center justify-between rounded-md border border-[#C2592B]/20 bg-[#F7EBE4] px-3 py-1.5 text-xs font-semibold text-[#9E441E]">
                <span>{t.cartDrawer.totalSavings}</span>
                <BdtPrice amount={totalSavings} />
              </div>
            )}

            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-[#6B655E]">
                {t.cartDrawer.subtotal}
              </span>
              <BdtPrice
                amount={subtotal}
                className="text-lg font-bold text-[#1C1917]"
              />
            </div>

            <p className="text-[11px] text-[#6B655E]">
              {t.cartDrawer.deliveryNote}
            </p>

            <div className="grid grid-cols-1 gap-2 pt-1">
              <button
                type="button"
                onClick={handleCheckout}
                className="flex h-11 w-full items-center justify-center rounded-md bg-[#C2592B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#9E441E] active:bg-[#853817] cursor-pointer"
              >
                {t.cartDrawer.proceedToCheckout}
              </button>
              <button
                type="button"
                onClick={closeCartDrawer}
                className="flex h-9 w-full items-center justify-center rounded-md border border-[#E5E0D8] bg-white px-4 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#C2592B] cursor-pointer"
              >
                {t.cartDrawer.continueShopping}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
