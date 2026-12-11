import { Suspense } from "react";
import { connection } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { BrandRecord, CategoryRecord } from "@/types/store";
import { AdminCatalogManager } from "@/components/admin/AdminCatalogManager";

async function AdminCatalogLoader() {
  await connection();
  const admin = createAdminSupabaseClient();

  let categories: CategoryRecord[] = [];
  let brands: BrandRecord[] = [];

  if (admin) {
    const [catRes, brandRes] = await Promise.all([
      admin.from("categories").select("*").order("sort_order", { ascending: true }),
      admin.from("brands").select("*").order("sort_order", { ascending: true }),
    ]);
    categories = (catRes.data ?? []) as CategoryRecord[];
    brands = (brandRes.data ?? []) as BrandRecord[];
  }

  return (
    <AdminCatalogManager
      initialCategories={categories}
      initialBrands={brands}
    />
  );
}

export default function AdminCatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">
          Loading categories & brands...
        </div>
      }
    >
      <AdminCatalogLoader />
    </Suspense>
  );
}
