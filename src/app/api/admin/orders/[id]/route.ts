import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/requireAdminApi";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;

  const { data, error } = await guard.admin
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ order: data });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;

  let body: {
    order_status?: string;
    payment_status?: string;
    admin_note?: string;
  };
  try {
    body = (await request.json()) as {
      order_status?: string;
      payment_status?: string;
      admin_note?: string;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const { data: existing, error: fetchErr } = await guard.admin
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const updateFields: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (body.order_status) {
    updateFields.order_status = body.order_status;
  }

  if (body.payment_status) {
    updateFields.payment_status = body.payment_status;
    if (body.payment_status === "paid") {
      updateFields.advance_paid = existing.total_amount;
      updateFields.due_amount = 0;
    }
  }

  if (typeof body.admin_note === "string") {
    updateFields.admin_note = body.admin_note;
  }

  // Restore variant stock ONCE when transitioning an order to 'cancelled'
  if (
    body.order_status === "cancelled" &&
    existing.order_status !== "cancelled" &&
    !existing.stock_restored
  ) {
    const items = (existing.order_items ?? []) as Array<{
      variant_id: string;
      sku: string;
      quantity: number;
    }>;

    for (const item of items) {
      let variantRow: { id: string; stock_qty: number } | null = null;

      if (item.variant_id && UUID_REGEX.test(item.variant_id)) {
        const { data: byId } = await guard.admin
          .from("product_variants")
          .select("id, stock_qty")
          .eq("id", item.variant_id)
          .maybeSingle();
        variantRow = byId;
      }

      if (!variantRow && item.sku) {
        const { data: bySku } = await guard.admin
          .from("product_variants")
          .select("id, stock_qty")
          .eq("sku", item.sku)
          .maybeSingle();
        variantRow = bySku;
      }

      if (variantRow) {
        await guard.admin
          .from("product_variants")
          .update({
            stock_qty: (variantRow.stock_qty ?? 0) + (item.quantity || 1),
          })
          .eq("id", variantRow.id);
      }
    }

    updateFields.stock_restored = true;
  }

  const { data: updated, error: updateErr } = await guard.admin
    .from("orders")
    .update(updateFields)
    .eq("id", id)
    .select("*, order_items(*)")
    .single();

  if (updateErr || !updated) {
    return NextResponse.json(
      { error: updateErr?.message || "Failed to update order." },
      { status: 500 }
    );
  }

  return NextResponse.json({ order: updated });
}
