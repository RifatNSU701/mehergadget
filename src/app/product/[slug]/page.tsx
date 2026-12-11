import { Suspense } from "react";
import type { Metadata } from "next";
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
import { formatBDT } from "@/lib/i18n";
import { ProductDetailView } from "@/components/product/ProductDetailView";

export function generateStaticParams() {
  return getProducts().map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) {
    return {
      title: "Product Not Found",
    };
  }

  const priceText = formatBDT(product.base_price, "en");
  const primaryImage =
    product.images.find((img) => img.is_primary)?.url ?? product.images[0]?.url;
  const title = `${product.name_en} — ${priceText}`;
  const description =
    product.short_desc_en ||
    `${product.name_en} available at MeherGadget Bangladesh for ${priceText}.`;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | MeherGadget`,
      description,
      type: "website",
      ...(primaryImage ? { images: [{ url: primaryImage, alt: product.name_en }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | MeherGadget`,
      description,
      ...(primaryImage ? { images: [primaryImage] } : {}),
    },
  };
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
