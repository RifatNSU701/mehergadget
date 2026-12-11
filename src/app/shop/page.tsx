import { Suspense } from "react";
import { connection } from "next/server";
import {
  fetchBrands,
  fetchCategories,
  fetchProducts,
} from "@/lib/dataService";
import { ShopCatalogView } from "@/components/shop/ShopCatalogView";

async function LiveShopCatalog() {
  await connection();
  const [products, categories, brands] = await Promise.all([
    fetchProducts(),
    fetchCategories(),
    fetchBrands(),
  ]);

  return (
    <ShopCatalogView
      initialProducts={products}
      initialCategories={categories}
      initialBrands={brands}
    />
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 text-sm text-[#6B655E]">
          Loading catalog...
        </div>
      }
    >
      <LiveShopCatalog />
    </Suspense>
  );
}
