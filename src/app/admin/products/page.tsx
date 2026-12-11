import { Suspense } from "react";
import { connection } from "next/server";
import { fetchBrands, fetchCategories } from "@/lib/dataService";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  AdminProductsList,
  type AdminProductListItem,
} from "@/components/admin/AdminProductsList";

async function AdminProductsLoader() {
  await connection();
  const admin = createAdminSupabaseClient();
  const [categories, brands] = await Promise.all([
    fetchCategories(),
    fetchBrands(),
  ]);

  let products: AdminProductListItem[] = [];
  if (admin) {
    const { data } = await admin
      .from("products")
      .select(
        "id, slug, name_en, name_bn, brand_slug, category_slug, condition, base_price, is_active, is_featured, is_flash_deal, product_images(url, is_primary), product_variants(sku, stock_qty)"
      )
      .order("created_at", { ascending: false });

    products = (data ?? []) as AdminProductListItem[];
  }

  return (
    <AdminProductsList
      initialProducts={products}
      categories={categories}
      brands={brands}
    />
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">
          Loading products...
        </div>
      }
    >
      <AdminProductsLoader />
    </Suspense>
  );
}
