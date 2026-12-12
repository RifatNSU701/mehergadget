"use client";

import { useCallback, useMemo } from "react";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useHydrated } from "@/hooks/useHydrated";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  buildWishlistItem,
  useWishlistStore,
  type WishlistItem,
} from "@/store/wishlistStore";
import type { Product } from "@/types/store";

export function useWishlist() {
  const hydrated = useHydrated();
  const { user } = useCustomerAuth();
  const items = useWishlistStore((state) => state.items);
  const addItem = useWishlistStore((state) => state.addItem);
  const removeItem = useWishlistStore((state) => state.removeItem);

  const activeItems = useMemo(
    () => (hydrated ? items : []),
    [hydrated, items]
  );

  const isWishlisted = useCallback(
    (productId: string, slug?: string) =>
      activeItems.some(
        (entry) =>
          entry.productId === productId || (slug ? entry.slug === slug : false)
      ),
    [activeItems]
  );

  const toggleWishlistProduct = useCallback(
    (product: Product): boolean => {
      const currentlySaved = useWishlistStore
        .getState()
        .items.some(
          (entry) =>
            entry.productId === product.id || entry.slug === product.slug
        );

      if (currentlySaved) {
        removeItem(product.id, product.slug);
        if (user && isSupabaseConfigured()) {
          void fetch(
            `/api/account/wishlist?productId=${encodeURIComponent(product.id)}&slug=${encodeURIComponent(product.slug)}`,
            { method: "DELETE" }
          ).catch(() => {});
        }
        return false;
      }

      const payload: WishlistItem = buildWishlistItem(product);
      addItem(payload);
      if (user && isSupabaseConfigured()) {
        void fetch("/api/account/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: product.id,
            slug: product.slug,
          }),
        }).catch(() => {});
      }
      return true;
    },
    [addItem, removeItem, user]
  );

  const removeWishlistItem = useCallback(
    (productId: string, slug?: string) => {
      removeItem(productId, slug);
      if (user && isSupabaseConfigured()) {
        const params = new URLSearchParams({ productId });
        if (slug) params.set("slug", slug);
        void fetch(`/api/account/wishlist?${params.toString()}`, {
          method: "DELETE",
        }).catch(() => {});
      }
    },
    [removeItem, user]
  );

  return {
    hydrated,
    items: activeItems,
    isWishlisted,
    toggleWishlistProduct,
    removeWishlistItem,
  };
}
