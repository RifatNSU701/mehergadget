import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { fetchProducts } from "@/lib/dataService";
import { WishlistView } from "@/components/wishlist/WishlistView";

export const metadata: Metadata = {
  title: "My Wishlist",
  description: "Saved smartphones, smartwatches, and gadgets at MeherGadget.",
};

async function LiveWishlistPage() {
  await connection();
  const products = await fetchProducts();
  return <WishlistView catalogProducts={products} />;
}

export default function WishlistPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6B655E]">
          Loading wishlist...
        </div>
      }
    >
      <LiveWishlistPage />
    </Suspense>
  );
}
