import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { fetchProducts } from "@/lib/dataService";
import { OffersView } from "@/components/info/OffersView";

export const metadata: Metadata = {
  title: "Special Offers & Flash Deals",
  description:
    "Live flash deals and discounted authentic smartphones, smartwatches, and audio gear at MeherGadget Bangladesh.",
};

async function LiveOffersPage() {
  await connection();
  const products = await fetchProducts();
  return <OffersView products={products} />;
}

export default function OffersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6B655E]">
          Loading offers...
        </div>
      }
    >
      <LiveOffersPage />
    </Suspense>
  );
}
