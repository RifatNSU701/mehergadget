import { Suspense } from "react";
import { ShopCatalogView } from "@/components/shop/ShopCatalogView";

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 text-sm text-[#6B655E]">
          Loading catalog...
        </div>
      }
    >
      <ShopCatalogView />
    </Suspense>
  );
}
