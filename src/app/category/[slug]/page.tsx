import { Suspense } from "react";
import type { Metadata } from "next";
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await fetchCategories();
  const category = getCategoryBySlug(slug, categories);

  if (!category) {
    return {
      title: "Category Not Found",
    };
  }

  const title = category.name_en;
  const description =
    category.subtitle_en ||
    `Shop authentic ${category.name_en} in Bangladesh at MeherGadget.`;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | MeherGadget`,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | MeherGadget`,
      description,
    },
  };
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
