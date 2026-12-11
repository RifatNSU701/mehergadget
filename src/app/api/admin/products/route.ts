import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

interface ProductPayload {
  slug?: string;
  name_en?: string;
  name_bn?: string;
  short_desc_en?: string;
  short_desc_bn?: string;
  description_en?: string;
  description_bn?: string;
  brand_slug?: string;
  category_slug?: string;
  condition?: "brand_new" | "pre_owned";
  warranty_type?: "official" | "unofficial";
  warranty_label_en?: string;
  warranty_label_bn?: string;
  base_price?: number;
  regular_price?: number;
  is_featured?: boolean;
  is_flash_deal?: boolean;
  is_active?: boolean;
  images?: Array<{
    url: string;
    alt?: string;
    is_primary?: boolean;
  }>;
  variants?: Array<{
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
  specs?: Array<{
    group: string;
    label_en: string;
    label_bn?: string;
    value_en: string;
    value_bn?: string;
  }>;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function revalidateStorefrontProductPaths(slug?: string, categorySlug?: string) {
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/category/[slug]", "page");
  revalidatePath("/product/[slug]", "page");
  if (categorySlug) {
    revalidatePath(`/category/${categorySlug}`);
  }
  if (slug) {
    revalidatePath(`/product/${slug}`);
  }
}

export async function GET() {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.admin
    .from("products")
    .select("*, product_images(*), product_variants(*), product_specs(*)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch products." },
      { status: 500 }
    );
  }

  return NextResponse.json({ products: data ?? [] });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  let body: ProductPayload;
  try {
    body = (await request.json()) as ProductPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const nameEn = (body.name_en ?? "").trim();
  const nameBn = (body.name_bn ?? "").trim() || nameEn;
  const slug = slugify(body.slug || nameEn);

  if (!nameEn || !slug) {
    return NextResponse.json(
      { error: "Product English name and valid slug are required." },
      { status: 400 }
    );
  }

  const brandSlug = (body.brand_slug ?? "").trim().toLowerCase();
  const categorySlug = (body.category_slug ?? "").trim().toLowerCase();
  if (!brandSlug || !categorySlug) {
    return NextResponse.json(
      { error: "Brand and category are required." },
      { status: 400 }
    );
  }

  const basePrice = Math.max(0, Math.round(Number(body.base_price) || 0));
  const regularPrice = Math.max(
    basePrice,
    Math.round(Number(body.regular_price) || basePrice)
  );

  const { data: created, error: createErr } = await guard.admin
    .from("products")
    .insert({
      slug,
      name_en: nameEn,
      name_bn: nameBn,
      short_desc_en: (body.short_desc_en ?? "").trim(),
      short_desc_bn: (body.short_desc_bn ?? "").trim(),
      description_en: (body.description_en ?? "").trim(),
      description_bn: (body.description_bn ?? "").trim(),
      brand_slug: brandSlug,
      category_slug: categorySlug,
      condition: body.condition === "pre_owned" ? "pre_owned" : "brand_new",
      warranty_type:
        body.warranty_type === "unofficial" ? "unofficial" : "official",
      warranty_label_en: (body.warranty_label_en ?? "").trim(),
      warranty_label_bn: (body.warranty_label_bn ?? "").trim(),
      base_price: basePrice,
      regular_price: regularPrice,
      is_featured: Boolean(body.is_featured),
      is_flash_deal: Boolean(body.is_flash_deal),
      is_active: body.is_active !== false,
    })
    .select("*")
    .single();

  if (createErr || !created) {
    const status = createErr?.code === "23505" ? 409 : 500;
    return NextResponse.json(
      {
        error:
          createErr?.code === "23505"
            ? "A product with this slug already exists."
            : createErr?.message || "Failed to create product.",
      },
      { status }
    );
  }

  const productId = created.id as string;

  const images = Array.isArray(body.images) ? body.images : [];
  if (images.length > 0) {
    const hasPrimary = images.some((i) => i.is_primary);
    const imageRows = images.map((img, idx) => ({
      product_id: productId,
      url: img.url,
      alt: (img.alt ?? nameEn).trim(),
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

  const variants = Array.isArray(body.variants) ? body.variants : [];
  if (variants.length > 0) {
    const variantRows = variants.map((v, idx) => ({
      product_id: productId,
      sku:
        (v.sku ?? "").trim().toUpperCase() ||
        `${slug.toUpperCase()}-V${idx + 1}-${Date.now().toString().slice(-4)}`,
      color_name: (v.color_name ?? "").trim(),
      color_name_bn: (v.color_name_bn ?? "").trim(),
      color_hex: (v.color_hex ?? "#1C1917").trim(),
      ram: (v.ram ?? "").trim(),
      storage: (v.storage ?? "").trim(),
      region: (v.region ?? "Global").trim(),
      price: Math.max(0, Math.round(Number(v.price) || basePrice)),
      regular_price: Math.max(
        0,
        Math.round(Number(v.regular_price) || regularPrice)
      ),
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

  const specs = Array.isArray(body.specs) ? body.specs : [];
  if (specs.length > 0) {
    const specRows = specs
      .filter((s) => (s.label_en ?? "").trim() && (s.value_en ?? "").trim())
      .map((s, idx) => ({
        product_id: productId,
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

  revalidateStorefrontProductPaths(slug, categorySlug);

  return NextResponse.json({ product: created }, { status: 201 });
}
