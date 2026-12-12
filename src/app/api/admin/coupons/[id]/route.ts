import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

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

  const updates: Record<string, unknown> = {};
  if (typeof body.code === "string") {
    const normalized = body.code.trim().toUpperCase().replace(/\s+/g, "");
    if (normalized.length < 2) {
      return NextResponse.json({ error: "Invalid coupon code." }, { status: 400 });
    }
    updates.code = normalized;
  }
  if (body.discount_type === "fixed" || body.discount_type === "percent") {
    updates.discount_type = body.discount_type;
  }
  if (typeof body.discount_value === "number") {
    if (body.discount_value <= 0) {
      return NextResponse.json({ error: "Discount must be > 0." }, { status: 400 });
    }
    updates.discount_value = Math.round(body.discount_value);
  }
  if (typeof body.min_order_amount === "number") {
    updates.min_order_amount = Math.max(0, Math.round(body.min_order_amount));
  }
  if ("max_discount_amount" in body) {
    updates.max_discount_amount =
      body.max_discount_amount && Number(body.max_discount_amount) > 0
        ? Math.round(Number(body.max_discount_amount))
        : null;
  }
  if ("usage_limit" in body) {
    updates.usage_limit =
      body.usage_limit && Number(body.usage_limit) > 0
        ? Math.round(Number(body.usage_limit))
        : null;
  }
  if ("expires_at" in body) {
    updates.expires_at = body.expires_at
      ? new Date(String(body.expires_at)).toISOString()
      : null;
  }
  if (typeof body.is_active === "boolean") {
    updates.is_active = body.is_active;
  }

  const { data, error } = await guard.admin
    .from("coupons")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Coupon code already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ coupon: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const { error } = await guard.admin.from("coupons").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
