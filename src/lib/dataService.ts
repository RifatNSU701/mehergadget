import { DEFAULT_STORE_SETTINGS } from "@/config/storeSettings";
import {
  MOCK_BRANDS,
  MOCK_CATEGORIES,
  MOCK_PRODUCTS,
} from "@/data/mockProducts";
import { DICTIONARY } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import type {
  BrandRecord,
  CategoryRecord,
  HeroBannerRecord,
  Product,
  ProductFilterParams,
  ProductImage,
  ProductSpec,
  ProductVariant,
  StockState,
  StoreSettings,
} from "@/types/store";

export function getProductSavings(
  price: number,
  regularPrice: number
): number {
  return Math.max(0, regularPrice - price);
}

export function getProductTotalStock(product: Product): number {
  return product.variants.reduce((sum, v) => sum + v.stock_qty, 0);
}

export function getStockState(qty: number): StockState {
  if (qty <= 0) return "out_of_stock";
  if (qty <= 3) return "low_stock";
  return "in_stock";
}

export function getProducts(): Product[] {
  return MOCK_PRODUCTS.filter((p) => p.is_active);
}

export function getProductBySlug(slug: string): Product | undefined {
  return MOCK_PRODUCTS.find((p) => p.slug === slug && p.is_active);
}

export function getCategories(): CategoryRecord[] {
  return MOCK_CATEGORIES;
}

export function getCategoryBySlug(
  slug: string,
  categoriesList: CategoryRecord[] = MOCK_CATEGORIES
): CategoryRecord | undefined {
  return categoriesList.find((c) => c.slug === slug);
}

export function getBrands(): BrandRecord[] {
  return MOCK_BRANDS;
}

export function getBrandBySlug(
  slug: string,
  brandsList: BrandRecord[] = MOCK_BRANDS
): BrandRecord | undefined {
  return brandsList.find((b) => b.slug === slug);
}

export function getRelatedProducts(
  product: Product,
  limit = 4,
  sourceProducts: Product[] = getProducts()
): Product[] {
  const all = sourceProducts.filter((p) => p.id !== product.id && p.is_active);
  const sameCategory = all.filter(
    (p) => p.category_slug === product.category_slug
  );
  const sameBrand = all.filter(
    (p) =>
      p.brand_slug === product.brand_slug &&
      p.category_slug !== product.category_slug
  );
  const fallback = all.filter(
    (p) =>
      p.category_slug !== product.category_slug &&
      p.brand_slug !== product.brand_slug
  );
  return [...sameCategory, ...sameBrand, ...fallback].slice(0, limit);
}

export function getFilteredProducts(
  params: ProductFilterParams = {},
  sourceProducts: Product[] = getProducts()
): Product[] {
  const {
    q,
    category,
    brands,
    minPrice,
    maxPrice,
    ram,
    storage,
    condition,
    warranty,
    inStockOnly,
    sort = "featured",
  } = params;

  let result = sourceProducts.filter((product) => {
    if (!product.is_active) return false;

    if (category && category !== "all" && product.category_slug !== category) {
      return false;
    }

    if (brands && brands.length > 0 && !brands.includes(product.brand_slug)) {
      return false;
    }

    if (condition && product.condition !== condition) {
      return false;
    }

    if (warranty && product.warranty_type !== warranty) {
      return false;
    }

    if (inStockOnly && getProductTotalStock(product) <= 0) {
      return false;
    }

    if (typeof minPrice === "number" && !Number.isNaN(minPrice)) {
      if (product.base_price < minPrice) return false;
    }

    if (typeof maxPrice === "number" && !Number.isNaN(maxPrice)) {
      if (product.base_price > maxPrice) return false;
    }

    if (ram && ram.length > 0) {
      const hasRam = product.variants.some((v) => ram.includes(v.ram));
      if (!hasRam) return false;
    }

    if (storage && storage.length > 0) {
      const hasStorage = product.variants.some((v) =>
        storage.includes(v.storage)
      );
      if (!hasStorage) return false;
    }

    if (q && q.trim().length > 0) {
      const needle = q.trim().toLowerCase();
      const haystack = [
        product.name_en,
        product.name_bn,
        product.short_desc_en,
        product.short_desc_bn,
        product.brand_slug,
        product.category_slug,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(needle)) return false;
    }

    return true;
  });

  result = [...result].sort((a, b) => {
    if (sort === "price-asc") {
      return a.base_price - b.base_price;
    }
    if (sort === "price-desc") {
      return b.base_price - a.base_price;
    }
    if (sort === "discount") {
      return (
        getProductSavings(b.base_price, b.regular_price) -
        getProductSavings(a.base_price, a.regular_price)
      );
    }
    const scoreA = (a.is_featured ? 2 : 0) + (a.is_flash_deal ? 1 : 0);
    const scoreB = (b.is_featured ? 2 : 0) + (b.is_flash_deal ? 1 : 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.base_price - a.base_price;
  });

  return result;
}

export function getAvailableFilterFacets(
  sourceProducts: Product[] = getProducts()
): {
  rams: string[];
  storages: string[];
} {
  const ramSet = new Set<string>();
  const storageSet = new Set<string>();

  for (const product of sourceProducts) {
    for (const v of product.variants) {
      if (/^\d+GB$/i.test(v.ram)) {
        ramSet.add(v.ram);
      }
      if (/^\d+(GB|TB)$/i.test(v.storage)) {
        storageSet.add(v.storage);
      }
    }
  }

  return {
    rams: Array.from(ramSet).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)),
    storages: Array.from(storageSet).sort(
      (a, b) => parseInt(a, 10) - parseInt(b, 10)
    ),
  };
}

// ============================================================================
// LIVE SUPABASE SERVER FETCHERS (with automatic mock fallback)
// ============================================================================

interface DbProductRow {
  id: string;
  slug: string;
  name_en: string;
  name_bn: string;
  short_desc_en: string;
  short_desc_bn: string;
  description_en: string;
  description_bn: string;
  brand_slug: string;
  category_slug: string;
  condition: "brand_new" | "pre_owned";
  warranty_type: "official" | "unofficial";
  warranty_label_en: string;
  warranty_label_bn: string;
  base_price: number;
  regular_price: number;
  is_featured: boolean;
  is_flash_deal: boolean;
  is_active: boolean;
  product_images?: Array<{
    id: string;
    url: string;
    alt: string;
    is_primary: boolean;
    sort_order: number;
  }>;
  product_variants?: Array<{
    id: string;
    sku: string;
    color_name: string;
    color_name_bn: string;
    color_hex: string;
    ram: string;
    storage: string;
    region: string;
    price: number;
    regular_price: number;
    stock_qty: number;
    is_active: boolean;
  }>;
  product_specs?: Array<{
    spec_group: string;
    label_en: string;
    label_bn: string;
    value_en: string;
    value_bn: string;
    sort_order: number;
  }>;
}

function mapDbProductToProduct(row: DbProductRow): Product {
  const images: ProductImage[] = [...(row.product_images ?? [])]
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      is_primary: img.is_primary,
    }));

  const variants: ProductVariant[] = (row.product_variants ?? [])
    .filter((v) => v.is_active !== false)
    .map((v) => ({
      id: v.id,
      sku: v.sku,
      color_name: v.color_name,
      color_name_bn: v.color_name_bn || undefined,
      color_hex: v.color_hex,
      ram: v.ram,
      storage: v.storage,
      region: v.region,
      price: v.price,
      regular_price: v.regular_price,
      stock_qty: v.stock_qty,
    }));

  const validGroups = new Set<ProductSpec["group"]>([
    "Display",
    "Performance",
    "Camera",
    "Battery",
    "General",
  ]);
  const specs: ProductSpec[] = [...(row.product_specs ?? [])]
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((s) => ({
      group: validGroups.has(s.spec_group as ProductSpec["group"])
        ? (s.spec_group as ProductSpec["group"])
        : "General",
      label_en: s.label_en,
      label_bn: s.label_bn,
      value_en: s.value_en,
      value_bn: s.value_bn,
    }));

  return {
    id: row.id,
    slug: row.slug,
    name_en: row.name_en,
    name_bn: row.name_bn,
    short_desc_en: row.short_desc_en,
    short_desc_bn: row.short_desc_bn,
    description_en: row.description_en,
    description_bn: row.description_bn,
    brand_slug: row.brand_slug,
    category_slug: row.category_slug,
    condition: row.condition,
    warranty_type: row.warranty_type,
    warranty_label_en: row.warranty_label_en,
    warranty_label_bn: row.warranty_label_bn,
    base_price: row.base_price,
    regular_price: row.regular_price,
    is_featured: row.is_featured,
    is_flash_deal: row.is_flash_deal,
    is_active: row.is_active,
    images,
    variants,
    specs,
  };
}

export async function fetchProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return getProducts();
  }
  const supabase = createPublicSupabaseClient();
  if (!supabase) return getProducts();

  try {
    const { data, error } = await supabase
      .from("products")
      .select(
        "*, product_images(*), product_variants(*), product_specs(*)"
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return getProducts();
    }

    return (data as DbProductRow[]).map(mapDbProductToProduct);
  } catch {
    return getProducts();
  }
}

export async function fetchProductBySlug(
  slug: string
): Promise<Product | undefined> {
  if (!isSupabaseConfigured()) {
    return getProductBySlug(slug);
  }
  const supabase = createPublicSupabaseClient();
  if (!supabase) return getProductBySlug(slug);

  try {
    const { data, error } = await supabase
      .from("products")
      .select(
        "*, product_images(*), product_variants(*), product_specs(*)"
      )
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) {
      return getProductBySlug(slug);
    }

    return mapDbProductToProduct(data as DbProductRow);
  } catch {
    return getProductBySlug(slug);
  }
}

export async function fetchCategories(): Promise<CategoryRecord[]> {
  if (!isSupabaseConfigured()) {
    return getCategories();
  }
  const supabase = createPublicSupabaseClient();
  if (!supabase) return getCategories();

  try {
    const { data, error } = await supabase
      .from("categories")
      .select("slug, name_en, name_bn, subtitle_en, subtitle_bn")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return getCategories();
    }

    return data as CategoryRecord[];
  } catch {
    return getCategories();
  }
}

export async function fetchBrands(): Promise<BrandRecord[]> {
  if (!isSupabaseConfigured()) {
    return getBrands();
  }
  const supabase = createPublicSupabaseClient();
  if (!supabase) return getBrands();

  try {
    const { data, error } = await supabase
      .from("brands")
      .select("slug, name, tagline_en, tagline_bn")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return getBrands();
    }

    return data as BrandRecord[];
  } catch {
    return getBrands();
  }
}

export function getDefaultHeroBanners(): HeroBannerRecord[] {
  const enSlides = DICTIONARY.en.hero.slides;
  const bnSlides = DICTIONARY.bn.hero.slides;
  const enPromos = DICTIONARY.en.hero.promos;
  const bnPromos = DICTIONARY.bn.hero.promos;

  return [
    ...enSlides.map((slide, idx) => ({
      id: slide.id,
      slot: "hero_slide" as const,
      title_en: slide.title,
      title_bn: bnSlides[idx].title,
      subtitle_en: slide.subtitle,
      subtitle_bn: bnSlides[idx].subtitle,
      badge_en: slide.badge,
      badge_bn: bnSlides[idx].badge,
      price_label_en: String(slide.price),
      price_label_bn: String(bnSlides[idx].price),
      cta_label_en: slide.ctaLabel,
      cta_label_bn: bnSlides[idx].ctaLabel,
      cta_href: slide.href,
      image_url: slide.image,
      sort_order: idx + 1,
      is_active: true,
    })),
    ...enPromos.map((promo, idx) => ({
      id: promo.id,
      slot: (idx === 0 ? "promo_top" : "promo_bottom") as
        | "promo_top"
        | "promo_bottom",
      title_en: promo.title,
      title_bn: bnPromos[idx].title,
      subtitle_en: promo.subtitle,
      subtitle_bn: bnPromos[idx].subtitle,
      badge_en: promo.eyebrow,
      badge_bn: bnPromos[idx].eyebrow,
      price_label_en: "",
      price_label_bn: "",
      cta_label_en: promo.cta,
      cta_label_bn: bnPromos[idx].cta,
      cta_href: promo.href,
      image_url: promo.image,
      sort_order: idx + 1,
      is_active: true,
    })),
  ];
}

export async function fetchHeroBanners(): Promise<HeroBannerRecord[]> {
  if (!isSupabaseConfigured()) {
    return getDefaultHeroBanners();
  }
  const supabase = createPublicSupabaseClient();
  if (!supabase) return getDefaultHeroBanners();

  try {
    const { data, error } = await supabase
      .from("hero_banners")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return getDefaultHeroBanners();
    }

    return data as HeroBannerRecord[];
  } catch {
    return getDefaultHeroBanners();
  }
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_STORE_SETTINGS;
  }
  const supabase = createPublicSupabaseClient();
  if (!supabase) return DEFAULT_STORE_SETTINGS;

  try {
    const { data, error } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_STORE_SETTINGS;
    }

    return {
      store_name: data.store_name ?? DEFAULT_STORE_SETTINGS.store_name,
      tagline_en: data.tagline_en ?? DEFAULT_STORE_SETTINGS.tagline_en,
      tagline_bn: data.tagline_bn ?? DEFAULT_STORE_SETTINGS.tagline_bn,
      hotline: data.hotline ?? DEFAULT_STORE_SETTINGS.hotline,
      whatsapp_number:
        data.whatsapp_number ?? DEFAULT_STORE_SETTINGS.whatsapp_number,
      support_email: data.email ?? DEFAULT_STORE_SETTINGS.support_email,
      showroom_address_en:
        data.showroom_address_en ?? DEFAULT_STORE_SETTINGS.showroom_address_en,
      showroom_address_bn:
        data.showroom_address_bn ?? DEFAULT_STORE_SETTINGS.showroom_address_bn,
      dhaka_delivery_fee:
        data.delivery_inside_dhaka ?? DEFAULT_STORE_SETTINGS.dhaka_delivery_fee,
      nationwide_delivery_fee:
        data.delivery_outside_dhaka ??
        DEFAULT_STORE_SETTINGS.nationwide_delivery_fee,
      free_delivery_threshold: DEFAULT_STORE_SETTINGS.free_delivery_threshold,
      cod_advance_outside_dhaka:
        data.delivery_outside_dhaka ??
        DEFAULT_STORE_SETTINGS.cod_advance_outside_dhaka,
      bkash_number: data.bkash_number ?? DEFAULT_STORE_SETTINGS.bkash_number,
      bkash_account_type:
        data.bkash_type ?? DEFAULT_STORE_SETTINGS.bkash_account_type,
      nagad_number: data.nagad_number ?? DEFAULT_STORE_SETTINGS.nagad_number,
      nagad_account_type:
        data.nagad_type ?? DEFAULT_STORE_SETTINGS.nagad_account_type,
      flash_deal_active: DEFAULT_STORE_SETTINGS.flash_deal_active,
    };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}
