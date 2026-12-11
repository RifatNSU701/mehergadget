import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCategories, getCategoryBySlug } from "@/lib/dataService";
import { ShopCatalogView } from "@/components/shop/ShopCatalogView";

export function generateStaticParams() {
  return getCategories().map((cat) => ({ slug: cat.slug }));
}

export default async function CategoryPage({
  params,
}: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 text-sm text-[#6B655E]">
          Loading category...
        </div>
      }
    >
      <ShopCatalogView lockedCategorySlug={category.slug} />
    </Suspense>
  );
}
