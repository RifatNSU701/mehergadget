import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireCustomerApi } from "@/lib/supabase/requireCustomerApi";
import type { WishlistItem } from "@/store/wishlistStore";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface WishlistProductRow {
  product_id: string;
  created_at: string;
  products?: {
    id: string;
    slug: string;
    name_en: string;
    name_bn: string;
    base_price: number;
    regular_price: number;
    brand_slug: string;
    product_images?: Array<{
      url: string;
      is_primary: boolean;
      sort_order: number;
    }>;
  } | null;
}

async function resolveProductUuidIds(
  admin: SupabaseClient,
  productIds: string[],
  slugs: string[]
): Promise<string[]> {
  const validUuids = new Set<string>(
    productIds.filter((id) => UUID_REGEX.test(id))
  );

  const cleanSlugs = slugs.map((s) => s.trim()).filter(Boolean);
  if (cleanSlugs.length > 0) {
    const { data: matched } = await admin
      .from("products")
      .select("id")
      .in("slug", cleanSlugs);

    for (const row of matched ?? []) {
      if (row.id) validUuids.add(row.id);
    }
  }

  return Array.from(validUuids);
}

export async function GET() {
  const guard = await requireCustomerApi();
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.admin
    .from("customer_wishlists")
    .select(
      "product_id, created_at, products(id, slug, name_en, name_bn, base_price, regular_price, brand_slug, product_images(url, is_primary, sort_order))"
    )
    .eq("user_id", guard.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = (data ?? []) as unknown as WishlistProductRow[];
  const items: WishlistItem[] = rows
    .filter((row) => Boolean(row.products))
    .map((row) => {
      const p = row.products!;
      const sortedImgs = [...(p.product_images ?? [])].sort(
        (a, b) => a.sort_order - b.sort_order
      );
      const primary =
        sortedImgs.find((img) => img.is_primary)?.url ??
        sortedImgs[0]?.url ??
        "/images/products/detail-retail-box.svg";

      return {
        productId: p.id,
        slug: p.slug,
        name_en: p.name_en,
        name_bn: p.name_bn,
        image: primary,
        base_price: p.base_price,
        regular_price: p.regular_price,
        brand_slug: p.brand_slug,
      };
    });

  return NextResponse.json({
    productIds: items.map((i) => i.productId),
    items,
  });
}

export async function POST(request: Request) {
  const guard = await requireCustomerApi();
  if (!guard.ok) return guard.response;

  let body: {
    productId?: string;
    slug?: string;
    productIds?: string[];
    slugs?: string[];
  };
  try {
    body = (await request.json()) as {
      productId?: string;
      slug?: string;
      productIds?: string[];
      slugs?: string[];
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const candidateIds = [
    ...(body.productId ? [body.productId] : []),
    ...(Array.isArray(body.productIds) ? body.productIds : []),
  ];
  const candidateSlugs = [
    ...(body.slug ? [body.slug] : []),
    ...(Array.isArray(body.slugs) ? body.slugs : []),
  ];

  const resolvedIds = await resolveProductUuidIds(
    guard.admin,
    candidateIds,
    candidateSlugs
  );

  if (resolvedIds.length > 0) {
    const upsertRows = resolvedIds.map((pid) => ({
      user_id: guard.user.id,
      product_id: pid,
    }));

    const { error } = await guard.admin
      .from("customer_wishlists")
      .upsert(upsertRows, {
        onConflict: "user_id,product_id",
        ignoreDuplicates: true,
      });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true, addedIds: resolvedIds });
}

export async function DELETE(request: Request) {
  const guard = await requireCustomerApi();
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  let productId = searchParams.get("productId") ?? "";
  let slug = searchParams.get("slug") ?? "";

  if (!productId && !slug) {
    try {
      const body = (await request.json()) as {
        productId?: string;
        slug?: string;
      };
      productId = body.productId ?? "";
      slug = body.slug ?? "";
    } catch {
      // Ignore empty body
    }
  }

  const resolvedIds = await resolveProductUuidIds(
    guard.admin,
    productId ? [productId] : [],
    slug ? [slug] : []
  );

  if (resolvedIds.length > 0) {
    const { error } = await guard.admin
      .from("customer_wishlists")
      .delete()
      .eq("user_id", guard.user.id)
      .in("product_id", resolvedIds);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true });
}
