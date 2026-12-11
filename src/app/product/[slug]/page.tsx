import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  fetchBrands,
  fetchCategories,
  fetchProductBySlug,
  fetchProducts,
  getBrandBySlug,
  getCategoryBySlug,
  getProducts,
  getRelatedProducts,
} from "@/lib/dataService";
import { ProductDetailView } from "@/components/product/ProductDetailView";

export function generateStaticParams() {
  return getProducts().map((product) => ({ slug: product.slug }));
}

async function LiveProductDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const [product, allProducts, categories, brands] = await Promise.all([
    fetchProductBySlug(slug),
    fetchProducts(),
    fetchCategories(),
    fetchBrands(),
  ]);

  if (!product) {
    notFound();
  }

  const relatedProducts = getRelatedProducts(product, 4, allProducts);
  const categoryInfo = getCategoryBySlug(product.category_slug, categories);
  const brandInfo = getBrandBySlug(product.brand_slug, brands);

  return (
    <ProductDetailView
      product={product}
      relatedProducts={relatedProducts}
      categoryInfo={categoryInfo}
      brandInfo={brandInfo}
    />
  );
}

export default function ProductPage({
  params,
}: PageProps<"/product/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#6B655E]">
          Loading product details...
        </div>
      }
    >
      <LiveProductDetail params={params} />
    </Suspense>
  );
}
