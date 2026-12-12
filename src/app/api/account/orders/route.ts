import { NextResponse } from "next/server";
import { mapDbOrderToPublicOrder, type DbOrderRow } from "@/lib/orderMapper";
import { requireCustomerApi } from "@/lib/supabase/requireCustomerApi";

export async function GET() {
  const guard = await requireCustomerApi();
  if (!guard.ok) return guard.response;

  const { data: customer } = await guard.admin
    .from("customers")
    .select("id, phone")
    .eq("auth_user_id", guard.user.id)
    .maybeSingle();

  const filterExpr = customer?.phone
    ? `user_id.eq.${guard.user.id},customer_phone.eq.${customer.phone}`
    : `user_id.eq.${guard.user.id}`;

  const { data, error } = await guard.admin
    .from("orders")
    .select(
      "id, order_number, customer_id, customer_name, customer_phone, delivery_zone, delivery_address, delivery_note, payment_method, payment_status, mobile_wallet, sender_number, transaction_id, subtotal, delivery_fee, coupon_code, discount_amount, advance_paid, total_amount, due_amount, order_status, created_at, order_items(*)"
    )
    .or(filterExpr)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch customer orders." },
      { status: 500 }
    );
  }

  const orders = ((data ?? []) as DbOrderRow[]).map(mapDbOrderToPublicOrder);
  return NextResponse.json({ orders });
}
