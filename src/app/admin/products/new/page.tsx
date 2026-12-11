import { Suspense } from "react";
import { connection } from "next/server";
import { fetchBrands, fetchCategories } from "@/lib/dataService";
import { ProductForm } from "@/components/admin/ProductForm";

async function NewProductLoader() {
  await connection();
  const [categories, brands] = await Promise.all([
    fetchCategories(),
    fetchBrands(),
  ]);

  return <ProductForm mode="create" categories={categories} brands={brands} />;
}

export default function NewAdminProductPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">Loading editor...</div>
      }
    >
      <NewProductLoader />
    </Suspense>
  );
}
