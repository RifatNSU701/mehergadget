import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

export async function GET() {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.admin
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ coupons: data ?? [] });
}

interface CouponPayload {
  code?: string;
  discount_type?: "fixed" | "percent";
  discount_value?: number;
  min_order_amount?: number;
  max_discount_amount?: number | null;
  usage_limit?: number | null;
  expires_at?: string | null;
  is_active?: boolean;
}

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  let body: CouponPayload;
  try {
    body = (await request.json()) as CouponPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const code = (body.code ?? "").trim().toUpperCase().replace(/\s+/g, "");
  const discountType = body.discount_type === "percent" ? "percent" : "fixed";
  const discountValue = Math.round(Number(body.discount_value ?? 0));
  const minOrderAmount = Math.max(0, Math.round(Number(body.min_order_amount ?? 0)));
  const maxDiscount =
    body.max_discount_amount && Number(body.max_discount_amount) > 0
      ? Math.round(Number(body.max_discount_amount))
      : null;
  const usageLimit =
    body.usage_limit && Number(body.usage_limit) > 0
      ? Math.round(Number(body.usage_limit))
      : null;
  const expiresAt = body.expires_at ? new Date(body.expires_at).toISOString() : null;

  if (!code || code.length < 2) {
    return NextResponse.json(
      { error: "Coupon code must be at least 2 characters." },
      { status: 400 }
    );
  }
  if (discountValue <= 0) {
    return NextResponse.json(
      { error: "Discount value must be greater than 0." },
      { status: 400 }
    );
  }
  if (discountType === "percent" && discountValue > 100) {
    return NextResponse.json(
      { error: "Percentage discount cannot exceed 100%." },
      { status: 400 }
    );
  }

  const { data, error } = await guard.admin
    .from("coupons")
    .insert({
      code,
      discount_type: discountType,
      discount_value: discountValue,
      min_order_amount: minOrderAmount,
      max_discount_amount: maxDiscount,
      usage_limit: usageLimit,
      expires_at: expiresAt,
      is_active: body.is_active ?? true,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: `Coupon code "${code}" already exists.` },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ coupon: data }, { status: 201 });
}
