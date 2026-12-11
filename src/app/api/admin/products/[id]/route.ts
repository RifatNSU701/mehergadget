import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

function revalidateStorefront(slug?: string, categorySlug?: string) {
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/category/[slug]", "page");
  revalidatePath("/product/[slug]", "page");
  if (categorySlug) revalidatePath(`/category/${categorySlug}`);
  if (slug) revalidatePath(`/product/${slug}`);
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;

  const { data, error } = await guard.admin
    .from("products")
    .select("*, product_images(*), product_variants(*), product_specs(*)")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  return NextResponse.json({ product: data });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const updateFields: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  const scalarKeys = [
    "slug",
    "name_en",
    "name_bn",
    "short_desc_en",
    "short_desc_bn",
    "description_en",
    "description_bn",
    "brand_slug",
    "category_slug",
    "condition",
    "warranty_type",
    "warranty_label_en",
    "warranty_label_bn",
    "base_price",
    "regular_price",
    "is_featured",
    "is_flash_deal",
    "is_active",
  ] as const;

  for (const key of scalarKeys) {
    if (key in body && body[key] !== undefined) {
      updateFields[key] = body[key];
    }
  }

  const { data: updated, error: updateErr } = await guard.admin
    .from("products")
    .update(updateFields)
    .eq("id", id)
    .select("*")
    .single();

  if (updateErr || !updated) {
    return NextResponse.json(
      { error: updateErr?.message || "Failed to update product." },
      { status: 500 }
    );
  }

  // Replace images if provided
  if (Array.isArray(body.images)) {
    const images = body.images as Array<{
      url: string;
      alt?: string;
      is_primary?: boolean;
    }>;
    await guard.admin.from("product_images").delete().eq("product_id", id);

    if (images.length > 0) {
      const hasPrimary = images.some((i) => i.is_primary);
      const imageRows = images.map((img, idx) => ({
        product_id: id,
        url: img.url,
        alt: (img.alt ?? String(updated.name_en)).trim(),
        is_primary: hasPrimary ? Boolean(img.is_primary) : idx === 0,
        sort_order: idx + 1,
      }));
      const { error: imgErr } = await guard.admin
        .from("product_images")
        .insert(imageRows);
      if (imgErr) {
        return NextResponse.json({ error: imgErr.message }, { status: 500 });
      }
    }
  }

  // Replace variants cleanly if provided
  if (Array.isArray(body.variants)) {
    const variants = body.variants as Array<{
      id?: string;
      sku: string;
      color_name: string;
      color_name_bn?: string;
      color_hex: string;
      ram: string;
      storage: string;
      region: string;
      price: number;
      regular_price: number;
      stock_qty: number;
      is_active?: boolean;
    }>;

    await guard.admin.from("product_variants").delete().eq("product_id", id);

    if (variants.length > 0) {
      const variantRows = variants.map((v, idx) => ({
        product_id: id,
        sku:
          (v.sku ?? "").trim().toUpperCase() ||
          `${String(updated.slug).toUpperCase()}-V${idx + 1}-${Date.now().toString().slice(-4)}`,
        color_name: (v.color_name ?? "").trim(),
        color_name_bn: (v.color_name_bn ?? "").trim(),
        color_hex: (v.color_hex ?? "#1C1917").trim(),
        ram: (v.ram ?? "").trim(),
        storage: (v.storage ?? "").trim(),
        region: (v.region ?? "Global").trim(),
        price: Math.max(0, Math.round(Number(v.price) || 0)),
        regular_price: Math.max(0, Math.round(Number(v.regular_price) || 0)),
        stock_qty: Math.max(0, Math.round(Number(v.stock_qty) || 0)),
        is_active: v.is_active !== false,
      }));
      const { error: varErr } = await guard.admin
        .from("product_variants")
        .insert(variantRows);
      if (varErr) {
        return NextResponse.json({ error: varErr.message }, { status: 500 });
      }
    }
  }

  // Replace specs if provided
  if (Array.isArray(body.specs)) {
    const specs = body.specs as Array<{
      group: string;
      label_en: string;
      label_bn?: string;
      value_en: string;
      value_bn?: string;
    }>;

    await guard.admin.from("product_specs").delete().eq("product_id", id);

    const specRows = specs
      .filter((s) => (s.label_en ?? "").trim() && (s.value_en ?? "").trim())
      .map((s, idx) => ({
        product_id: id,
        spec_group: s.group || "General",
        label_en: s.label_en.trim(),
        label_bn: (s.label_bn ?? "").trim(),
        value_en: s.value_en.trim(),
        value_bn: (s.value_bn ?? "").trim(),
        sort_order: idx + 1,
      }));
    if (specRows.length > 0) {
      const { error: specErr } = await guard.admin
        .from("product_specs")
        .insert(specRows);
      if (specErr) {
        return NextResponse.json({ error: specErr.message }, { status: 500 });
      }
    }
  }

  revalidateStorefront(
    String(updated.slug),
    String(updated.category_slug)
  );

  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;

  const { data: existing } = await guard.admin
    .from("products")
    .select("slug, category_slug, product_images(url)")
    .eq("id", id)
    .maybeSingle();

  const { error } = await guard.admin.from("products").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Clean up any Supabase Storage images attached to this product
  const marker = "/storage/v1/object/public/product-images/";
  const storagePaths = ((existing?.product_images as Array<{ url: string }> | undefined) ?? [])
    .map((img) => {
      const idx = img.url.indexOf(marker);
      return idx >= 0 ? decodeURIComponent(img.url.slice(idx + marker.length)) : null;
    })
    .filter((p): p is string => Boolean(p));

  if (storagePaths.length > 0) {
    await guard.admin.storage.from("product-images").remove(storagePaths);
  }

  revalidateStorefront(
    existing?.slug as string | undefined,
    existing?.category_slug as string | undefined
  );

  return NextResponse.json({ deleted: true });
}
