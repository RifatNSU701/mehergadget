"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product, ProductVariant } from "@/types/store";

export interface CartItem {
  id: string; // `${productId}__${variantId}`
  productId: string;
  variantId: string;
  slug: string;
  name_en: string;
  name_bn: string;
  image: string;
  variantLabel: string;
  sku: string;
  price: number;
  regularPrice: number;
  quantity: number;
}

export function buildCartItemPayload(
  product: Product,
  variant?: ProductVariant
): Omit<CartItem, "quantity"> {
  const chosenVariant = variant ?? product.variants[0];
  const primaryImage =
    product.images.find((img) => img.is_primary)?.url ??
    product.images[0]?.url ??
    "/images/products/detail-retail-box.svg";

  const variantId = chosenVariant?.id ?? "default";
  const variantLabel = chosenVariant
    ? [
        chosenVariant.ram && chosenVariant.storage
          ? `${chosenVariant.ram}/${chosenVariant.storage}`
          : chosenVariant.storage || chosenVariant.ram,
        chosenVariant.color_name,
        chosenVariant.region,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  return {
    id: `${product.id}__${variantId}`,
    productId: product.id,
    variantId,
    slug: product.slug,
    name_en: product.name_en,
    name_bn: product.name_bn,
    image: primaryImage,
    variantLabel,
    sku: chosenVariant?.sku ?? product.slug.toUpperCase(),
    price: chosenVariant?.price ?? product.base_price,
    regularPrice: chosenVariant?.regular_price ?? product.regular_price,
  };
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  setItems: (items: CartItem[]) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item, quantity = 1) =>
        set((state) => {
          const safeQty = Math.max(1, quantity);
          const existing = state.items.find((entry) => entry.id === item.id);
          if (existing) {
            return {
              items: state.items.map((entry) =>
                entry.id === item.id
                  ? { ...entry, ...item, quantity: entry.quantity + safeQty }
                  : entry
              ),
            };
          }
          return {
            items: [...state.items, { ...item, quantity: safeQty }],
          };
        }),
      removeItem: (id) =>
        set((state) => ({
          items: state.items.filter((entry) => entry.id !== id),
        })),
      updateQuantity: (id, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((entry) => entry.id !== id)
              : state.items.map((entry) =>
                  entry.id === id ? { ...entry, quantity } : entry
                ),
        })),
      setItems: (items) => set({ items }),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "mehergadget-cart-v2",
    }
  )
);
