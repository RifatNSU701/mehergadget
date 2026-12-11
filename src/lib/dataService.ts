import {
  MOCK_BRANDS,
  MOCK_CATEGORIES,
  MOCK_PRODUCTS,
} from "@/data/mockProducts";
import type {
  BrandRecord,
  CategoryRecord,
  Product,
  ProductFilterParams,
  StockState,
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

export function getCategoryBySlug(slug: string): CategoryRecord | undefined {
  return MOCK_CATEGORIES.find((c) => c.slug === slug);
}

export function getBrands(): BrandRecord[] {
  return MOCK_BRANDS;
}

export function getBrandBySlug(slug: string): BrandRecord | undefined {
  return MOCK_BRANDS.find((b) => b.slug === slug);
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  const all = getProducts().filter((p) => p.id !== product.id);
  const sameCategory = all.filter((p) => p.category_slug === product.category_slug);
  const sameBrand = all.filter(
    (p) => p.brand_slug === product.brand_slug && p.category_slug !== product.category_slug
  );
  const fallback = all.filter(
    (p) => p.category_slug !== product.category_slug && p.brand_slug !== product.brand_slug
  );
  return [...sameCategory, ...sameBrand, ...fallback].slice(0, limit);
}

export function getFilteredProducts(params: ProductFilterParams = {}): Product[] {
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

  let result = getProducts().filter((product) => {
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
      const hasStorage = product.variants.some((v) => storage.includes(v.storage));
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
    // featured: featured first, then flash deal, then price desc
    const scoreA = (a.is_featured ? 2 : 0) + (a.is_flash_deal ? 1 : 0);
    const scoreB = (b.is_featured ? 2 : 0) + (b.is_flash_deal ? 1 : 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.base_price - a.base_price;
  });

  return result;
}

export function getAvailableFilterFacets(): {
  rams: string[];
  storages: string[];
} {
  const ramSet = new Set<string>();
  const storageSet = new Set<string>();

  for (const product of getProducts()) {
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
    storages: Array.from(storageSet).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)),
  };
}
