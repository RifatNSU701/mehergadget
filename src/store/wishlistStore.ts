"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "@/types/store";

export interface WishlistItem {
  productId: string;
  slug: string;
  name_en: string;
  name_bn: string;
  image: string;
  base_price: number;
  regular_price: number;
  brand_slug?: string;
}

export function buildWishlistItem(product: Product): WishlistItem {
  const primaryImage =
    product.images.find((img) => img.is_primary)?.url ??
    product.images[0]?.url ??
    "/images/products/detail-retail-box.svg";

  return {
    productId: product.id,
    slug: product.slug,
    name_en: product.name_en,
    name_bn: product.name_bn,
    image: primaryImage,
    base_price: product.base_price,
    regular_price: product.regular_price,
    brand_slug: product.brand_slug,
  };
}

interface WishlistState {
  items: WishlistItem[];
  addItem: (item: WishlistItem) => void;
  removeItem: (productId: string, slug?: string) => void;
  setItems: (items: WishlistItem[]) => void;
  clearWishlist: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          if (
            state.items.some(
              (entry) =>
                entry.productId === item.productId || entry.slug === item.slug
            )
          ) {
            return state;
          }
          return { items: [item, ...state.items] };
        }),
      removeItem: (productId, slug) =>
        set((state) => ({
          items: state.items.filter(
            (entry) =>
              entry.productId !== productId &&
              (!slug || entry.slug !== slug)
          ),
        })),
      setItems: (items) => set({ items }),
      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: "mehergadget_wishlist_v1",
    }
  )
);
