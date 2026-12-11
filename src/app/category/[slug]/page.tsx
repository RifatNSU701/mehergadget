import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  fetchBrands,
  fetchCategories,
  fetchProducts,
  getCategories,
  getCategoryBySlug,
} from "@/lib/dataService";
import { ShopCatalogView } from "@/components/shop/ShopCatalogView";

export function generateStaticParams() {
  return getCategories().map((cat) => ({ slug: cat.slug }));
}

async function LiveCategoryCatalog({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const [products, categories, brands] = await Promise.all([
    fetchProducts(),
    fetchCategories(),
    fetchBrands(),
  ]);
  const category = getCategoryBySlug(slug, categories);

  if (!category) {
    notFound();
  }

  return (
    <ShopCatalogView
      lockedCategorySlug={category.slug}
      initialProducts={products}
      initialCategories={categories}
      initialBrands={brands}
    />
  );
}

export default function CategoryPage({
  params,
}: PageProps<"/category/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 text-sm text-[#6B655E]">
          Loading category...
        </div>
      }
    >
      <LiveCategoryCatalog params={params} />
    </Suspense>
  );
}
