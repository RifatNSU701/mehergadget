"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useCartStore, type CartItem } from "@/store/cartStore";
import { useWishlistStore, type WishlistItem } from "@/store/wishlistStore";

export interface CustomerProfileData {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  default_address: string;
  total_orders?: number;
  total_spent?: number;
}

interface CustomerAuthContextValue {
  user: User | null;
  profile: CustomerProfileData | null;
  isLoading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(
  null
);

function mergeCartItems(localItems: CartItem[], remoteItems: CartItem[]): CartItem[] {
  const map = new Map<string, CartItem>();
  for (const item of remoteItems) {
    map.set(item.id, item);
  }
  for (const local of localItems) {
    const existing = map.get(local.id);
    if (existing) {
      map.set(local.id, {
        ...local,
        quantity: Math.max(existing.quantity, local.quantity),
      });
    } else {
      map.set(local.id, local);
    }
  }
  return Array.from(map.values());
}

function mergeWishlistItems(
  localItems: WishlistItem[],
  remoteItems: WishlistItem[]
): WishlistItem[] {
  const map = new Map<string, WishlistItem>();
  for (const remote of remoteItems) {
    map.set(remote.slug || remote.productId, remote);
  }
  for (const local of localItems) {
    const key = local.slug || local.productId;
    if (!map.has(key)) {
      map.set(key, local);
    }
  }
  return Array.from(map.values());
}

export function CustomerAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfileData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured());

  const cartItems = useCartStore((state) => state.items);
  const setCartItems = useCartStore((state) => state.setItems);

  const syncedUserIdRef = useRef<string | null>(null);
  const skipNextSyncRef = useRef(false);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/account/profile", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { profile?: CustomerProfileData };
        setProfile(data.profile ?? null);
      }
    } catch {
      // Ignore profile fetch errors
    }
  }, []);

  const syncInitialCartOnSignIn = useCallback(
    async (userId: string) => {
      if (syncedUserIdRef.current === userId) return;
      syncedUserIdRef.current = userId;

      try {
        const res = await fetch("/api/account/cart", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { items?: CartItem[] };
        const remoteItems = data.items ?? [];
        const localItems = useCartStore.getState().items;
        const merged = mergeCartItems(localItems, remoteItems);

        skipNextSyncRef.current = true;
        setCartItems(merged);

        if (
          JSON.stringify(merged) !== JSON.stringify(remoteItems)
        ) {
          await fetch("/api/account/cart", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: merged }),
          });
        }

        // Also sync guest wishlist into customer_wishlists on sign-in
        const wishRes = await fetch("/api/account/wishlist", {
          cache: "no-store",
        });
        if (wishRes.ok) {
          const wishData = (await wishRes.json()) as {
            items?: WishlistItem[];
          };
          const remoteWish = wishData.items ?? [];
          const localWish = useWishlistStore.getState().items;
          const mergedWish = mergeWishlistItems(localWish, remoteWish);
          useWishlistStore.getState().setItems(mergedWish);

          const remoteKeys = new Set(
            remoteWish.map((w) => w.slug || w.productId)
          );
          const localOnly = localWish.filter(
            (w) => !remoteKeys.has(w.slug || w.productId)
          );
          if (localOnly.length > 0) {
            await fetch("/api/account/wishlist", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                productIds: localOnly.map((w) => w.productId),
                slugs: localOnly.map((w) => w.slug),
              }),
            });
          }
        }
      } catch {
        // Ignore sync failure
      }
    },
    [setCartItems]
  );

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    const supabase = createBrowserSupabaseClient();
    let mounted = true;

    void supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      const currentUser = data.user ?? null;
      setUser(currentUser);
      setIsLoading(false);
      if (currentUser) {
        void fetchProfile();
        void syncInitialCartOnSignIn(currentUser.id);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setIsLoading(false);

      if (nextUser) {
        void fetchProfile();
        void syncInitialCartOnSignIn(nextUser.id);
      } else {
        syncedUserIdRef.current = null;
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile, syncInitialCartOnSignIn]);

  // Debounced cross-device cart sync while signed in
  useEffect(() => {
    if (!user || !isSupabaseConfigured()) return;
    if (syncedUserIdRef.current !== user.id) return;

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void fetch("/api/account/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cartItems }),
      }).catch(() => {});
    }, 450);

    return () => window.clearTimeout(timer);
  }, [cartItems, user]);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();
    syncedUserIdRef.current = null;
    setUser(null);
    setProfile(null);
  }, []);

  const value = useMemo<CustomerAuthContextValue>(
    () => ({
      user,
      profile,
      isLoading,
      refreshProfile: fetchProfile,
      signOut,
    }),
    [user, profile, isLoading, fetchProfile, signOut]
  );

  return (
    <CustomerAuthContext.Provider value={value}>
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth(): CustomerAuthContextValue {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error(
      "useCustomerAuth must be used within a CustomerAuthProvider"
    );
  }
  return ctx;
}
