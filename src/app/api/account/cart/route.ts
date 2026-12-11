import { NextResponse } from "next/server";
import { requireCustomerApi } from "@/lib/supabase/requireCustomerApi";
import type { CartItem } from "@/store/cartStore";

function sanitizeCartItems(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is CartItem => {
      if (!entry || typeof entry !== "object") return false;
      const obj = entry as Record<string, unknown>;
      return (
        typeof obj.id === "string" &&
        typeof obj.productId === "string" &&
        typeof obj.price === "number" &&
        typeof obj.quantity === "number" &&
        obj.quantity > 0
      );
    })
    .map((item) => ({
      id: item.id,
      productId: item.productId,
      variantId: String(item.variantId ?? "default"),
      slug: String(item.slug ?? ""),
      name_en: String(item.name_en ?? ""),
      name_bn: String(item.name_bn ?? item.name_en ?? ""),
      image: String(item.image ?? "/images/products/detail-retail-box.svg"),
      variantLabel: String(item.variantLabel ?? ""),
      sku: String(item.sku ?? ""),
      price: Math.max(0, Math.round(item.price)),
      regularPrice: Math.max(
        Math.round(item.price),
        Math.round(item.regularPrice ?? item.price)
      ),
      quantity: Math.max(1, Math.min(20, Math.round(item.quantity))),
    }));
}

export async function GET() {
  const guard = await requireCustomerApi();
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.admin
    .from("customer_carts")
    .select("items")
    .eq("user_id", guard.user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    items: sanitizeCartItems(data?.items),
  });
}

export async function PUT(request: Request) {
  const guard = await requireCustomerApi();
  if (!guard.ok) return guard.response;

  let body: { items?: unknown };
  try {
    body = (await request.json()) as { items?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const sanitized = sanitizeCartItems(body.items);

  const { error } = await guard.admin.from("customer_carts").upsert(
    {
      user_id: guard.user.id,
      items: sanitized,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ items: sanitized });
}
