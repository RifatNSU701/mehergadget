import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { mapDbOrderToPublicOrder, type DbOrderRow } from "@/lib/orderMapper";

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase admin client is not configured." },
      { status: 503 }
    );
  }

  const { orderNumber } = await context.params;
  const normalized = (orderNumber ?? "").trim().toUpperCase();

  if (!normalized) {
    return NextResponse.json({ error: "Order number required." }, { status: 400 });
  }

  const { data, error } = await admin
    .from("orders")
    .select(
      "id, order_number, customer_id, customer_name, customer_phone, delivery_zone, delivery_address, delivery_note, payment_method, payment_status, mobile_wallet, sender_number, transaction_id, subtotal, delivery_fee, coupon_code, discount_amount, advance_paid, total_amount, due_amount, order_status, created_at, order_items(*)"
    )
    .eq("order_number", normalized)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to fetch order receipt." },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({
    order: mapDbOrderToPublicOrder(data as DbOrderRow),
  });
}
