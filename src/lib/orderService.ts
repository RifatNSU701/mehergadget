import { DEFAULT_STORE_SETTINGS } from "@/config/storeSettings";
import { isValidBdPhone, normalizeBdPhone, normalizeDigits } from "@/lib/phone";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useCartStore, type CartItem } from "@/store/cartStore";
import type {
  Customer,
  Order,
  OrderItem,
  PaymentMethod,
  WalletProvider,
} from "@/types/store";

export { isValidBdPhone, normalizeBdPhone, normalizeDigits };

const ORDERS_STORAGE_KEY = "mehergadget_orders_v1";
const CUSTOMERS_STORAGE_KEY = "mehergadget_customers_v1";
const LAST_ORDER_KEY = "mehergadget_last_order_v1";

export const SEEDED_ORDERS: Order[] = [
  {
    id: "ord-seed-4821",
    order_number: "MG-2026-4821",
    customer_id: "cust-seed-1",
    customer_name: "Rafiqul Islam",
    customer_phone: "01711223344",
    shipping_address: "House 22, Road 9, Sector 7, Uttara, Dhaka",
    delivery_zone: "dhaka",
    delivery_fee: DEFAULT_STORE_SETTINGS.dhaka_delivery_fee,
    delivery_note: "Please call 15 minutes before arriving.",
    subtotal: 162000,
    discount_total: 10000,
    grand_total: 162070,
    advance_paid: 0,
    due_on_delivery: 162070,
    payment_method: "cod",
    payment_verification_status: "unpaid",
    status: "shipped",
    items: [
      {
        id: "oi-seed-1",
        order_id: "ord-seed-4821",
        product_id: "prod-iphone-16-pro-max",
        variant_id: "var-16pm-des-256-sg",
        sku: "MG-IP16PM-DT256-SG",
        product_name: "iPhone 16 Pro Max",
        product_name_bn: "আইফোন ১৬ প্রো ম্যাক্স",
        product_slug: "iphone-16-pro-max",
        product_image: "/images/products/iphone-16-pro-max.svg",
        variant_label: "8GB/256GB · Desert Titanium · SG / Global",
        quantity: 1,
        unit_price: 162000,
        regular_price: 172000,
        line_total: 162000,
      },
    ],
    created_at: "2026-12-09T11:30:00.000Z",
  },
  {
    id: "ord-seed-3109",
    order_number: "MG-2026-3109",
    customer_id: "cust-seed-2",
    customer_name: "Nusrat Jahan",
    customer_phone: "01855667788",
    shipping_address: "Agrabad Commercial Area, Chattogram",
    delivery_zone: "nationwide",
    delivery_fee: DEFAULT_STORE_SETTINGS.nationwide_delivery_fee,
    subtotal: 25900,
    discount_total: 2600,
    grand_total: 26030,
    advance_paid: 130,
    due_on_delivery: 25900,
    payment_method: "bkash",
    payment_verification_status: "pending_verification",
    wallet_provider: "bkash",
    sender_phone: "01855667788",
    trx_id: "BKH84M92PL",
    status: "confirmed",
    items: [
      {
        id: "oi-seed-2",
        order_id: "ord-seed-3109",
        product_id: "prod-airpods-pro-2",
        variant_id: "var-app2-wht-global",
        sku: "MG-APP2-USBC-GL",
        product_name: "AirPods Pro 2 (USB-C)",
        product_name_bn: "এয়ারপডস প্রো ২ (ইউএসবি-সি)",
        product_slug: "airpods-pro-2-usbc",
        product_image: "/images/products/airpods-pro-2-usbc.svg",
        variant_label: "H2 Chip/USB-C MagSafe · White · Global / USA",
        quantity: 1,
        unit_price: 25900,
        regular_price: 28500,
        line_total: 25900,
      },
    ],
    created_at: "2026-12-08T16:15:00.000Z",
  },
];

function readStoredOrders(): Order[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch {
    return [];
  }
}

function writeStoredOrders(orders: Order[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage errors
  }
}

function readStoredCustomers(): Customer[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOMERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Customer[]) : [];
  } catch {
    return [];
  }
}

function writeStoredCustomers(customers: Customer[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(customers));
  } catch {
    // Ignore storage errors
  }
}

function getAllLocalOrdersMerged(): Order[] {
  const stored = readStoredOrders();
  const storedNumbers = new Set(stored.map((o) => o.order_number));
  const missingSeeds = SEEDED_ORDERS.filter(
    (seed) => !storedNumbers.has(seed.order_number)
  );
  return [...stored, ...missingSeeds];
}

function saveLastOrderRef(orderNumber: string, customerPhone: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LAST_ORDER_KEY,
      JSON.stringify({
        order_number: orderNumber,
        customer_phone: customerPhone,
      })
    );
  } catch {
    // Ignore storage error
  }
}

function generateLocalOrderNumber(existingNumbers: Set<string>): string {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const random4 = Math.floor(1000 + Math.random() * 9000);
    const candidate = `MG-2026-${random4}`;
    if (!existingNumbers.has(candidate)) {
      return candidate;
    }
  }
  return `MG-2026-${String(Date.now()).slice(-4)}`;
}

export interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  deliveryZone: "dhaka" | "nationwide";
  deliveryNote?: string;
  paymentMode: "cod" | "manual_wallet";
  walletProvider?: WalletProvider;
  senderPhone?: string;
  trxId?: string;
  advanceAmount?: number;
  couponCode?: string;
  items: CartItem[];
  lang?: "en" | "bn";
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  if (isSupabaseConfigured()) {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as { order?: Order; error?: string };

    if (!res.ok) {
      // Fallback to localStorage only if server indicates Supabase admin is unconfigured (503)
      if (res.status !== 503) {
        throw new Error(data.error || "Failed to place order.");
      }
    } else if (data.order) {
      saveLastOrderRef(data.order.order_number, data.order.customer_phone);
      useCartStore.getState().clearCart();
      return data.order;
    }
  }

  // Fallback localStorage implementation
  const existingOrders = getAllLocalOrdersMerged();
  const existingNumbers = new Set(existingOrders.map((o) => o.order_number));

  const orderId = `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const orderNumber = generateLocalOrderNumber(existingNumbers);
  const normalizedPhone = normalizeBdPhone(payload.customerPhone);

  const deliveryFee =
    payload.deliveryZone === "dhaka"
      ? DEFAULT_STORE_SETTINGS.dhaka_delivery_fee
      : DEFAULT_STORE_SETTINGS.nationwide_delivery_fee;

  const subtotal = payload.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const discountTotal = payload.items.reduce(
    (sum, item) =>
      sum + Math.max(0, item.regularPrice - item.price) * item.quantity,
    0
  );
  const grandTotal = subtotal + deliveryFee;

  const isManualWallet = payload.paymentMode === "manual_wallet";
  const advancePaid = isManualWallet
    ? Math.min(grandTotal, Math.max(0, Math.round(payload.advanceAmount ?? deliveryFee)))
    : 0;
  const dueOnDelivery = Math.max(0, grandTotal - advancePaid);

  const paymentMethod: PaymentMethod = isManualWallet
    ? payload.walletProvider ?? "bkash"
    : "cod";

  const customers = readStoredCustomers();
  const existingCustomerIdx = customers.findIndex(
    (c) => normalizeBdPhone(c.phone) === normalizedPhone
  );
  let customerId: string;

  if (existingCustomerIdx >= 0) {
    const current = customers[existingCustomerIdx];
    customerId = current.id;
    customers[existingCustomerIdx] = {
      ...current,
      full_name: payload.customerName.trim(),
      default_address: payload.shippingAddress.trim(),
      total_orders: current.total_orders + 1,
      total_spent: current.total_spent + grandTotal,
    };
  } else {
    customerId = `cust-${Date.now()}`;
    customers.unshift({
      id: customerId,
      full_name: payload.customerName.trim(),
      phone: normalizedPhone,
      email: "",
      default_address: payload.shippingAddress.trim(),
      total_orders: 1,
      total_spent: grandTotal,
      is_blocked: false,
      admin_notes: "",
      created_at: new Date().toISOString(),
    });
  }
  writeStoredCustomers(customers);

  const orderItems: OrderItem[] = payload.items.map((item, idx) => ({
    id: `oi-${Date.now()}-${idx}`,
    order_id: orderId,
    product_id: item.productId,
    variant_id: item.variantId,
    sku: item.sku,
    product_name: item.name_en,
    product_name_bn: item.name_bn,
    product_slug: item.slug,
    product_image: item.image,
    variant_label: item.variantLabel,
    quantity: item.quantity,
    unit_price: item.price,
    regular_price: item.regularPrice,
    line_total: item.price * item.quantity,
  }));

  const newOrder: Order = {
    id: orderId,
    order_number: orderNumber,
    customer_id: customerId,
    customer_name: payload.customerName.trim(),
    customer_phone: normalizedPhone,
    shipping_address: payload.shippingAddress.trim(),
    delivery_zone: payload.deliveryZone,
    delivery_fee: deliveryFee,
    delivery_note: payload.deliveryNote?.trim() || undefined,
    subtotal,
    discount_total: discountTotal,
    grand_total: grandTotal,
    advance_paid: advancePaid,
    due_on_delivery: dueOnDelivery,
    payment_method: paymentMethod,
    payment_verification_status: isManualWallet
      ? "pending_verification"
      : "unpaid",
    wallet_provider: isManualWallet ? payload.walletProvider ?? "bkash" : undefined,
    sender_phone:
      isManualWallet && payload.senderPhone
        ? normalizeBdPhone(payload.senderPhone)
        : undefined,
    trx_id:
      isManualWallet && payload.trxId
        ? payload.trxId.trim().toUpperCase()
        : undefined,
    status: "pending",
    items: orderItems,
    created_at: new Date().toISOString(),
  };

  const stored = readStoredOrders();
  writeStoredOrders([newOrder, ...stored]);
  saveLastOrderRef(newOrder.order_number, newOrder.customer_phone);
  useCartStore.getState().clearCart();

  return newOrder;
}

export async function getOrderByNumber(
  orderNumber: string
): Promise<Order | null> {
  if (isSupabaseConfigured()) {
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderNumber.trim())}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as { order?: Order };
        if (data.order) return data.order;
      }
      if (res.status === 404) {
        const seedMatch = SEEDED_ORDERS.find(
          (o) =>
            o.order_number.toUpperCase() === orderNumber.trim().toUpperCase()
        );
        return seedMatch ?? null;
      }
    } catch {
      // Fallback below
    }
  }

  const normalizedTarget = orderNumber.trim().toUpperCase();
  const match = getAllLocalOrdersMerged().find(
    (o) => o.order_number.toUpperCase() === normalizedTarget
  );
  return match ?? null;
}

export async function trackOrder(
  orderNumber: string,
  phone: string
): Promise<Order | null> {
  const normalizedTarget = orderNumber.trim().toUpperCase();
  const normalizedPhone = normalizeBdPhone(phone);
  if (!normalizedTarget || !normalizedPhone) return null;

  if (isSupabaseConfigured()) {
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(normalizedTarget)}&phone=${encodeURIComponent(normalizedPhone)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as { order?: Order };
        if (data.order) return data.order;
      }
      if (res.status === 404) {
        const seedMatch = SEEDED_ORDERS.find(
          (o) =>
            o.order_number.toUpperCase() === normalizedTarget &&
            normalizeBdPhone(o.customer_phone) === normalizedPhone
        );
        return seedMatch ?? null;
      }
    } catch {
      // Fallback below
    }
  }

  const match = getAllLocalOrdersMerged().find(
    (o) =>
      o.order_number.toUpperCase() === normalizedTarget &&
      normalizeBdPhone(o.customer_phone) === normalizedPhone
  );
  return match ?? null;
}

export function getLastLocalOrderRef(): {
  order_number: string;
  customer_phone: string;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      order_number?: string;
      customer_phone?: string;
    };
    if (parsed.order_number && parsed.customer_phone) {
      return {
        order_number: parsed.order_number,
        customer_phone: parsed.customer_phone,
      };
    }
    return null;
  } catch {
    return null;
  }
}
