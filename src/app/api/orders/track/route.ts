import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { mapDbOrderToPublicOrder, type DbOrderRow } from "@/lib/orderMapper";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/phone";

export async function GET(request: Request) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase admin client is not configured." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const orderNumber = (searchParams.get("orderNumber") ?? "").trim().toUpperCase();
  const phoneRaw = searchParams.get("phone") ?? "";
  const phone = normalizeBdPhone(phoneRaw);

  if (!orderNumber || !isValidBdPhone(phone)) {
    return NextResponse.json(
      { error: "Both orderNumber and a valid 11-digit phone are required." },
      { status: 400 }
    );
  }

  const { data, error } = await admin
    .from("orders")
    .select(
      "id, order_number, customer_id, customer_name, customer_phone, delivery_zone, delivery_address, delivery_note, payment_method, payment_status, mobile_wallet, sender_number, transaction_id, subtotal, delivery_fee, coupon_code, discount_amount, advance_paid, total_amount, due_amount, order_status, created_at, order_items(*)"
    )
    .eq("order_number", orderNumber)
    .eq("customer_phone", phone)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to track order." },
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
