import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { fetchBrands, fetchCategories } from "@/lib/dataService";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { ProductSpec } from "@/types/store";
import { ProductForm, type ProductFormData } from "@/components/admin/ProductForm";

async function EditProductLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const admin = createAdminSupabaseClient();
  if (!admin) notFound();

  const [{ data: product }, categories, brands] = await Promise.all([
    admin
      .from("products")
      .select("*, product_images(*), product_variants(*), product_specs(*)")
      .eq("id", id)
      .maybeSingle(),
    fetchCategories(),
    fetchBrands(),
  ]);

  if (!product) {
    notFound();
  }

  const initialData: ProductFormData = {
    id: product.id,
    name_en: product.name_en,
    name_bn: product.name_bn,
    slug: product.slug,
    brand_slug: product.brand_slug,
    category_slug: product.category_slug,
    condition: product.condition,
    warranty_type: product.warranty_type,
    warranty_label_en: product.warranty_label_en,
    warranty_label_bn: product.warranty_label_bn,
    base_price: product.base_price,
    regular_price: product.regular_price,
    short_desc_en: product.short_desc_en,
    short_desc_bn: product.short_desc_bn,
    description_en: product.description_en,
    description_bn: product.description_bn,
    is_active: product.is_active,
    is_featured: product.is_featured,
    is_flash_deal: product.is_flash_deal,
    images: ((product.product_images ?? []) as Array<{
      url: string;
      alt: string;
      is_primary: boolean;
      sort_order: number;
    }>)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((img) => ({
        url: img.url,
        alt: img.alt,
        is_primary: img.is_primary,
      })),
    variants: ((product.product_variants ?? []) as Array<{
      sku: string;
      color_name: string;
      color_name_bn: string;
      color_hex: string;
      ram: string;
      storage: string;
      region: string;
      price: number;
      regular_price: number;
      stock_qty: number;
      is_active: boolean;
    }>).map((v) => ({
      sku: v.sku,
      color_name: v.color_name,
      color_name_bn: v.color_name_bn ?? "",
      color_hex: v.color_hex,
      ram: v.ram,
      storage: v.storage,
      region: v.region,
      price: v.price,
      regular_price: v.regular_price,
      stock_qty: v.stock_qty,
      is_active: v.is_active,
    })),
    specs: ((product.product_specs ?? []) as Array<{
      spec_group: string;
      label_en: string;
      label_bn: string;
      value_en: string;
      value_bn: string;
      sort_order: number;
    }>)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((s) => ({
        group: (s.spec_group as ProductSpec["group"]) || "General",
        label_en: s.label_en,
        label_bn: s.label_bn,
        value_en: s.value_en,
        value_bn: s.value_bn,
      })),
  };

  return (
    <ProductForm
      mode="edit"
      initialData={initialData}
      categories={categories}
      brands={brands}
    />
  );
}

export default function EditAdminProductPage({
  params,
}: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#6B655E]">Loading product...</div>
      }
    >
      <EditProductLoader params={params} />
    </Suspense>
  );
}
