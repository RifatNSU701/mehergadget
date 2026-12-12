import type { Order, OrderItem } from "@/types/store";

interface DbOrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  product_name_en: string;
  product_name_bn: string;
  variant_label: string;
  sku: string;
  image_url: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface DbOrderRow {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_zone: "dhaka" | "nationwide";
  delivery_address: string;
  delivery_note: string;
  payment_method: Order["payment_method"];
  payment_status: Order["payment_verification_status"];
  mobile_wallet: string;
  sender_number: string;
  transaction_id: string;
  subtotal: number;
  delivery_fee: number;
  coupon_code?: string | null;
  discount_amount?: number | null;
  advance_paid: number;
  total_amount: number;
  due_amount: number;
  order_status: Order["status"];
  created_at: string;
  order_items?: DbOrderItemRow[];
}

export function mapDbOrderToPublicOrder(row: DbOrderRow): Order {
  const items: OrderItem[] = (row.order_items ?? []).map((item) => ({
    id: item.id,
    order_id: item.order_id,
    product_id: item.product_id,
    variant_id: item.variant_id,
    sku: item.sku,
    product_name: item.product_name_en,
    product_name_bn: item.product_name_bn || undefined,
    product_image: item.image_url || undefined,
    variant_label: item.variant_label,
    quantity: item.quantity,
    unit_price: item.unit_price,
    line_total: item.line_total,
  }));

  return {
    id: row.id,
    order_number: row.order_number,
    customer_id: row.customer_id ?? "",
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    shipping_address: row.delivery_address,
    delivery_zone: row.delivery_zone,
    delivery_fee: row.delivery_fee,
    delivery_note: row.delivery_note || undefined,
    subtotal: row.subtotal,
    discount_total: 0,
    coupon_code: row.coupon_code || undefined,
    discount_amount: row.discount_amount ?? 0,
    grand_total: row.total_amount,
    advance_paid: row.advance_paid,
    due_on_delivery: row.due_amount,
    payment_method: row.payment_method,
    payment_verification_status: row.payment_status,
    wallet_provider:
      row.mobile_wallet === "bkash" || row.mobile_wallet === "nagad"
        ? row.mobile_wallet
        : undefined,
    sender_phone: row.sender_number || undefined,
    trx_id: row.transaction_id || undefined,
    status: row.order_status,
    items,
    created_at: row.created_at,
  };
}
