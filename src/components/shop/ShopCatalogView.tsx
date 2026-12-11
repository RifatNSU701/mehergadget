"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  CheckCircle2,
  ChevronRight,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import {
  getAvailableFilterFacets,
  getBrands,
  getCategories,
  getCategoryBySlug,
  getFilteredProducts,
  getProducts,
} from "@/lib/dataService";
import { toBengaliDigits } from "@/lib/i18n";
import type {
  BrandRecord,
  CategoryRecord,
  Product,
  ProductCondition,
  SortOption,
  WarrantyType,
} from "@/types/store";
import { ProductCard } from "@/components/product/ProductCard";

interface ShopCatalogViewProps {
  lockedCategorySlug?: string;
  initialProducts?: Product[];
  initialCategories?: CategoryRecord[];
  initialBrands?: BrandRecord[];
}

interface FilterState {
  category: string;
  brands: string[];
  minPrice: string;
  maxPrice: string;
  ram: string[];
  storage: string[];
  condition: ProductCondition | "";
  warranty: WarrantyType | "";
  inStockOnly: boolean;
}

const DEFAULT_FILTERS: FilterState = {
  category: "all",
  brands: [],
  minPrice: "",
  maxPrice: "",
  ram: [],
  storage: [],
  condition: "",
  warranty: "",
  inStockOnly: false,
};

export function ShopCatalogView({
  lockedCategorySlug,
  initialProducts,
  initialCategories,
  initialBrands,
}: ShopCatalogViewProps) {
  const { lang, t } = useLanguage();
  const searchParams = useSearchParams();

  const urlQuery = searchParams.get("q") ?? "";
  const urlBrand = searchParams.get("brand") ?? "";
  const urlCategory = searchParams.get("category") ?? "";
  const urlSort = (searchParams.get("sort") as SortOption | null) ?? "featured";
  const resolvedUrlSort: SortOption = [
    "featured",
    "price-asc",
    "price-desc",
    "discount",
  ].includes(urlSort)
    ? urlSort
    : "featured";

  const syncKey = `${lockedCategorySlug ?? ""}|${urlCategory}|${urlBrand}|${resolvedUrlSort}`;
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);

  const [filters, setFilters] = useState<FilterState>(() => ({
    ...DEFAULT_FILTERS,
    category: lockedCategorySlug ?? (urlCategory || "all"),
    brands: urlBrand ? [urlBrand] : [],
  }));
  const [draftFilters, setDraftFilters] = useState<FilterState>(filters);
  const [sort, setSort] = useState<SortOption>(resolvedUrlSort);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (syncKey !== prevSyncKey) {
    const next: FilterState = {
      ...DEFAULT_FILTERS,
      category: lockedCategorySlug ?? (urlCategory || "all"),
      brands: urlBrand ? [urlBrand] : [],
    };
    setPrevSyncKey(syncKey);
    setFilters(next);
    setDraftFilters(next);
    setSort(resolvedUrlSort);
  }

  useEffect(() => {
    if (!isMobileFilterOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMobileFilterOpen]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const sourceProducts = useMemo(
    () => initialProducts ?? getProducts(),
    [initialProducts]
  );
  const categories = useMemo(
    () => initialCategories ?? getCategories(),
    [initialCategories]
  );
  const brands = useMemo(
    () => initialBrands ?? getBrands(),
    [initialBrands]
  );
  const facets = useMemo(
    () => getAvailableFilterFacets(sourceProducts),
    [sourceProducts]
  );
  const lockedCategory = lockedCategorySlug
    ? getCategoryBySlug(lockedCategorySlug, categories)
    : undefined;

  const filteredProducts = useMemo(() => {
    return getFilteredProducts(
      {
        q: urlQuery,
        category: lockedCategorySlug ?? filters.category,
        brands: filters.brands,
        minPrice: filters.minPrice ? Number(filters.minPrice) : undefined,
        maxPrice: filters.maxPrice ? Number(filters.maxPrice) : undefined,
        ram: filters.ram,
        storage: filters.storage,
        condition: filters.condition || undefined,
        warranty: filters.warranty || undefined,
        inStockOnly: filters.inStockOnly,
        sort,
      },
      sourceProducts
    );
  }, [urlQuery, lockedCategorySlug, filters, sort, sourceProducts]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (!lockedCategorySlug && filters.category !== "all") count += 1;
    count += filters.brands.length;
    if (filters.minPrice || filters.maxPrice) count += 1;
    count += filters.ram.length;
    count += filters.storage.length;
    if (filters.condition) count += 1;
    if (filters.warranty) count += 1;
    if (filters.inStockOnly) count += 1;
    return count;
  }, [filters, lockedCategorySlug]);

  const resetAllFilters = () => {
    const clean: FilterState = {
      ...DEFAULT_FILTERS,
      category: lockedCategorySlug ?? "all",
    };
    setFilters(clean);
    setDraftFilters(clean);
  };

  const toggleArrayValue = (
    current: FilterState,
    setter: (next: FilterState) => void,
    field: "brands" | "ram" | "storage",
    value: string
  ) => {
    const exists = current[field].includes(value);
    const updated = exists
      ? current[field].filter((item) => item !== value)
      : [...current[field], value];
    setter({ ...current, [field]: updated });
  };

  const pageTitle = lockedCategory
    ? lang === "bn"
      ? lockedCategory.name_bn
      : lockedCategory.name_en
    : urlQuery
      ? `${t.shopPage.searchResultsFor} "${urlQuery}"`
      : t.shopPage.allGadgets;

  const formattedResultCount =
    lang === "bn"
      ? toBengaliDigits(filteredProducts.length)
      : String(filteredProducts.length);
  const formattedFilterCount =
    lang === "bn"
      ? toBengaliDigits(activeFilterCount)
      : String(activeFilterCount);

  const renderFilterControls = (
    state: FilterState,
    onChange: (next: FilterState) => void
  ) => (
    <div className="space-y-5">
      {/* Category */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
          {t.shopPage.categoryLabel}
        </h3>
        <div className="mt-2.5 space-y-1">
          {lockedCategorySlug ? (
            <>
              <Link
                href="/shop"
                className="block rounded-md px-2.5 py-1.5 text-xs font-medium text-[#6B655E] hover:bg-[#FAF9F7] hover:text-[#1C1917]"
              >
                {t.shopPage.allCategories}
              </Link>
              {categories.map((cat) => {
                const active = cat.slug === lockedCategorySlug;
                return (
                  <Link
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    className={`block rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[#F7EBE4] text-[#9E441E]"
                        : "text-[#6B655E] hover:bg-[#FAF9F7] hover:text-[#1C1917]"
                    }`}
                  >
                    {lang === "bn" ? cat.name_bn : cat.name_en}
                  </Link>
                );
              })}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onChange({ ...state, category: "all" })}
                className={`w-full text-left rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  state.category === "all"
                    ? "bg-[#F7EBE4] text-[#9E441E]"
                    : "text-[#6B655E] hover:bg-[#FAF9F7] hover:text-[#1C1917]"
                }`}
              >
                {t.shopPage.allCategories}
              </button>
              {categories.map((cat) => {
                const active = state.category === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => onChange({ ...state, category: cat.slug })}
                    className={`w-full text-left rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#F7EBE4] text-[#9E441E]"
                        : "text-[#6B655E] hover:bg-[#FAF9F7] hover:text-[#1C1917]"
                    }`}
                  >
                    {lang === "bn" ? cat.name_bn : cat.name_en}
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* Price Range */}
      <div className="border-t border-[#E5E0D8] pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
          {t.shopPage.priceRangeLabel}
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={state.minPrice}
            onChange={(e) => onChange({ ...state, minPrice: e.target.value })}
            placeholder={t.shopPage.minPricePlaceholder}
            aria-label={t.shopPage.minPricePlaceholder}
            className="h-9 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs text-[#1C1917] placeholder:text-[#6B655E] focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
          />
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={state.maxPrice}
            onChange={(e) => onChange({ ...state, maxPrice: e.target.value })}
            placeholder={t.shopPage.maxPricePlaceholder}
            aria-label={t.shopPage.maxPricePlaceholder}
            className="h-9 w-full rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-2.5 text-xs text-[#1C1917] placeholder:text-[#6B655E] focus:border-[#C2592B] focus:bg-white focus:outline-none tabular-nums"
          />
        </div>
      </div>

      {/* Brands */}
      <div className="border-t border-[#E5E0D8] pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
          {t.shopPage.brandLabel}
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {brands.map((brand) => {
            const checked = state.brands.includes(brand.slug);
            return (
              <label
                key={brand.slug}
                className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  checked
                    ? "border-[#C2592B] bg-[#F7EBE4] text-[#9E441E]"
                    : "border-[#E5E0D8] bg-[#FAF9F7] text-[#1C1917] hover:border-[#C2592B]/50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    toggleArrayValue(state, onChange, "brands", brand.slug)
                  }
                  className="h-3.5 w-3.5 accent-[#C2592B]"
                />
                <span className="truncate">{brand.name}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* RAM */}
      <div className="border-t border-[#E5E0D8] pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
          {t.shopPage.ramLabel}
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {facets.rams.map((ram) => {
            const active = state.ram.includes(ram);
            return (
              <button
                key={ram}
                type="button"
                onClick={() => toggleArrayValue(state, onChange, "ram", ram)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? "border-[#C2592B] bg-[#C2592B] text-white"
                    : "border-[#E5E0D8] bg-[#FAF9F7] text-[#1C1917] hover:border-[#C2592B]/60"
                }`}
              >
                {ram}
              </button>
            );
          })}
        </div>
      </div>

      {/* Storage */}
      <div className="border-t border-[#E5E0D8] pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
          {t.shopPage.storageLabel}
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {facets.storages.map((storage) => {
            const active = state.storage.includes(storage);
            return (
              <button
                key={storage}
                type="button"
                onClick={() =>
                  toggleArrayValue(state, onChange, "storage", storage)
                }
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? "border-[#C2592B] bg-[#C2592B] text-white"
                    : "border-[#E5E0D8] bg-[#FAF9F7] text-[#1C1917] hover:border-[#C2592B]/60"
                }`}
              >
                {storage}
              </button>
            );
          })}
        </div>
      </div>

      {/* Condition */}
      <div className="border-t border-[#E5E0D8] pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
          {t.shopPage.conditionLabel}
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {[
            { value: "" as const, label: t.shopPage.allConditions },
            { value: "brand_new" as const, label: t.shopPage.brandNew },
            { value: "pre_owned" as const, label: t.shopPage.preOwned },
          ].map((opt) => (
            <button
              key={opt.value || "all"}
              type="button"
              onClick={() => onChange({ ...state, condition: opt.value })}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                state.condition === opt.value
                  ? "border-[#1C1917] bg-[#1C1917] text-white"
                  : "border-[#E5E0D8] bg-[#FAF9F7] text-[#1C1917] hover:border-[#C2592B]/60"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Warranty */}
      <div className="border-t border-[#E5E0D8] pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1917]">
          {t.shopPage.warrantyLabel}
        </h3>
        <div className="mt-2.5 space-y-1.5">
          {[
            { value: "" as const, label: t.shopPage.allWarranties },
            { value: "official" as const, label: t.shopPage.official },
            { value: "unofficial" as const, label: t.shopPage.unofficial },
          ].map((opt) => (
            <label
              key={opt.value || "all"}
              className="flex items-center gap-2 text-xs font-medium text-[#1C1917] cursor-pointer"
            >
              <input
                type="radio"
                name={`warranty-${lockedCategorySlug ?? "shop"}`}
                checked={state.warranty === opt.value}
                onChange={() => onChange({ ...state, warranty: opt.value })}
                className="h-3.5 w-3.5 accent-[#C2592B]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* In Stock Only */}
      <div className="border-t border-[#E5E0D8] pt-4">
        <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1C1917] cursor-pointer">
          <span>{t.shopPage.inStockOnly}</span>
          <input
            type="checkbox"
            checked={state.inStockOnly}
            onChange={(e) =>
              onChange({ ...state, inStockOnly: e.target.checked })
            }
            className="h-4 w-4 accent-[#C2592B]"
          />
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-4 sm:px-6 sm:py-6">
      {/* Breadcrumb & Header */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#6B655E]">
        <Link href="/" className="hover:text-[#C2592B]">
          {t.shopPage.home}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link href="/shop" className="hover:text-[#C2592B]">
          {t.shopPage.allGadgets}
        </Link>
        {lockedCategory && (
          <>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-semibold text-[#1C1917]">
              {lang === "bn" ? lockedCategory.name_bn : lockedCategory.name_en}
            </span>
          </>
        )}
      </nav>

      <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5E0D8] pb-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
            {pageTitle}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#6B655E]">
            {t.shopPage.showingCount}{" "}
            <span className="font-bold text-[#1C1917] tabular-nums">
              {formattedResultCount}
            </span>{" "}
            {t.shopPage.productsLabel}
          </p>
        </div>

        {/* Desktop Sort Bar */}
        <div className="hidden lg:flex items-center gap-2.5">
          <label
            htmlFor="desktop-sort"
            className="text-xs font-semibold text-[#6B655E]"
          >
            {t.shopPage.sortLabel}:
          </label>
          <select
            id="desktop-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            className="h-9 rounded-md border border-[#E5E0D8] bg-white px-3 text-xs font-semibold text-[#1C1917] focus:border-[#C2592B] focus:outline-none cursor-pointer"
          >
            <option value="featured">{t.shopPage.sortOptions.featured}</option>
            <option value="price-asc">{t.shopPage.sortOptions["price-asc"]}</option>
            <option value="price-desc">{t.shopPage.sortOptions["price-desc"]}</option>
            <option value="discount">{t.shopPage.sortOptions.discount}</option>
          </select>
        </div>
      </div>

      {/* Mobile Compact Sticky Filter & Sort Bar (< lg) */}
      <div className="sticky top-[57px] z-30 -mx-3.5 mb-3.5 border-b border-[#E5E0D8] bg-[#F6F4F0]/95 px-3.5 py-2.5 lg:hidden">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setDraftFilters(filters);
              setIsMobileFilterOpen(true);
            }}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-[#E5E0D8] bg-white px-3 text-xs font-semibold text-[#1C1917] cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#C2592B]" aria-hidden="true" />
            <span>{t.shopPage.filtersBtn}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex min-w-4.5 items-center justify-center rounded bg-[#C2592B] px-1 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                {formattedFilterCount}
              </span>
            )}
          </button>

          <div className="relative">
            <ArrowUpDown
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#C2592B]"
              aria-hidden="true"
            />
            <select
              aria-label={t.shopPage.sortLabel}
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="h-9 w-full appearance-none rounded-md border border-[#E5E0D8] bg-white pl-8 pr-3 text-xs font-semibold text-[#1C1917] focus:border-[#C2592B] focus:outline-none cursor-pointer"
            >
              <option value="featured">{t.shopPage.sortOptions.featured}</option>
              <option value="price-asc">{t.shopPage.sortOptions["price-asc"]}</option>
              <option value="price-desc">{t.shopPage.sortOptions["price-desc"]}</option>
              <option value="discount">{t.shopPage.sortOptions.discount}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Desktop Sticky Left Filter Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-28 rounded-lg border border-[#E5E0D8] bg-white p-4">
            <div className="mb-4 flex items-center justify-between border-b border-[#E5E0D8] pb-3">
              <h2 className="text-sm font-bold text-[#1C1917]">
                {t.shopPage.filterTitle}
              </h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-[#C2592B] hover:text-[#9E441E] cursor-pointer"
                >
                  {t.shopPage.clearAll}
                </button>
              )}
            </div>
            {renderFilterControls(filters, setFilters)}
          </div>
        </aside>

        {/* Product Results Column */}
        <div className="lg:col-span-9">
          {/* Active Filter Chips */}
          {(activeFilterCount > 0 || urlQuery) && (
            <div className="mb-3.5 flex flex-wrap items-center gap-1.5">
              {filters.brands.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() =>
                    toggleArrayValue(filters, setFilters, "brands", b)
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-2 py-1 text-[11px] font-semibold text-[#9E441E] cursor-pointer"
                >
                  <span className="capitalize">{b}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
              {filters.ram.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggleArrayValue(filters, setFilters, "ram", r)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-2 py-1 text-[11px] font-semibold text-[#9E441E] cursor-pointer"
                >
                  <span>{r} RAM</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
              {filters.storage.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() =>
                    toggleArrayValue(filters, setFilters, "storage", s)
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-2 py-1 text-[11px] font-semibold text-[#9E441E] cursor-pointer"
                >
                  <span>{s}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
              {filters.condition && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, condition: "" })}
                  className="inline-flex items-center gap-1 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-2 py-1 text-[11px] font-semibold text-[#9E441E] cursor-pointer"
                >
                  <span>
                    {filters.condition === "brand_new"
                      ? t.shopPage.brandNew
                      : t.shopPage.preOwned}
                  </span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              {filters.warranty && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...filters, warranty: "" })}
                  className="inline-flex items-center gap-1 rounded-md border border-[#C2592B]/25 bg-[#F7EBE4] px-2 py-1 text-[11px] font-semibold text-[#9E441E] cursor-pointer"
                >
                  <span>
                    {filters.warranty === "official"
                      ? t.shopPage.official
                      : t.shopPage.unofficial}
                  </span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ml-1 text-xs font-semibold text-[#C2592B] hover:underline cursor-pointer"
                >
                  {t.shopPage.clearAll}
                </button>
              )}
            </div>
          )}

          {/* Product Grid */}
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onOrderNotify={setToastMessage}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-[#E5E0D8] bg-white p-8 sm:p-12 text-center">
              <p className="text-base font-bold text-[#1C1917]">
                {t.shopPage.emptyTitle}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-[#6B655E]">
                {t.shopPage.emptySubtitle}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex h-9 items-center rounded-md border border-[#E5E0D8] bg-[#FAF9F7] px-4 text-xs font-semibold text-[#1C1917] hover:border-[#C2592B] cursor-pointer"
                  >
                    {t.shopPage.clearAll}
                  </button>
                )}
                <Link
                  href="/shop"
                  className="inline-flex h-9 items-center rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white hover:bg-[#9E441E]"
                >
                  {t.shopPage.browseAllBtn}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet Filter Drawer (< lg) */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          isMobileFilterOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!isMobileFilterOpen}
      >
        <div
          onClick={() => setIsMobileFilterOpen(false)}
          className="absolute inset-0 bg-[#1C1917]/50"
        />

        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.shopPage.filterTitle}
          className={`absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-xl border-t border-[#E5E0D8] bg-white transition-transform duration-250 ease-out ${
            isMobileFilterOpen ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#E5E0D8] px-4 py-3.5">
            <h2 className="text-sm font-bold text-[#1C1917]">
              {t.shopPage.filterTitle}
            </h2>
            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(false)}
              aria-label="Close filters"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E0D8] text-[#6B655E] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            {renderFilterControls(draftFilters, setDraftFilters)}
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-[#E5E0D8] bg-[#FAF9F7] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => {
                const clean: FilterState = {
                  ...DEFAULT_FILTERS,
                  category: lockedCategorySlug ?? "all",
                };
                setDraftFilters(clean);
                setFilters(clean);
                setIsMobileFilterOpen(false);
              }}
              className="h-10 rounded-md border border-[#E5E0D8] bg-white text-xs font-semibold text-[#1C1917] cursor-pointer"
            >
              {t.shopPage.resetFilters}
            </button>
            <button
              type="button"
              onClick={() => {
                setFilters(draftFilters);
                setIsMobileFilterOpen(false);
              }}
              className="h-10 rounded-md bg-[#C2592B] text-xs font-semibold text-white hover:bg-[#9E441E] cursor-pointer"
            >
              {t.shopPage.applyFilters}
            </button>
          </div>
        </div>
      </div>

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
