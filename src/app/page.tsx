import { Suspense } from "react";
import { connection } from "next/server";
import {
  fetchBrands,
  fetchHeroBanners,
  fetchProducts,
} from "@/lib/dataService";
import { HomeStorefront } from "@/components/home/HomeStorefront";

async function LiveHomeStorefront() {
  await connection();
  const [products, brands, banners] = await Promise.all([
    fetchProducts(),
    fetchBrands(),
    fetchHeroBanners(),
  ]);

  return (
    <HomeStorefront
      initialProducts={products}
      initialBrands={brands}
      initialBanners={banners}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeStorefront />}>
      <LiveHomeStorefront />
    </Suspense>
  );
}
