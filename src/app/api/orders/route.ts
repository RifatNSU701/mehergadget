import { after, NextResponse } from "next/server";
import { validateCouponOnServer } from "@/lib/couponValidator";
import { sendNewOrderAlert } from "@/lib/notifications";
import { DEFAULT_STORE_SETTINGS } from "@/config/storeSettings";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isValidBdPhone, normalizeBdPhone, normalizeDigits } from "@/lib/phone";
import type { Order, OrderItem, PaymentMethod, WalletProvider } from "@/types/store";

interface IncomingOrderItem {
  productId: string;
  variantId?: string;
  sku?: string;
  name_en: string;
  name_bn?: string;
  slug?: string;
  image?: string;
  variantLabel?: string;
  price: number;
  regularPrice?: number;
  quantity: number;
}

interface IncomingOrderBody {
  customerName?: string;
  customerPhone?: string;
  shippingAddress?: string;
  deliveryZone?: "dhaka" | "nationwide";
  deliveryNote?: string;
  paymentMode?: "cod" | "manual_wallet";
  walletProvider?: WalletProvider;
  senderPhone?: string;
  trxId?: string;
  advanceAmount?: number;
  couponCode?: string;
  items?: IncomingOrderItem[];
  lang?: "en" | "bn";
}

function generateOrderNumber(): string {
  const random4 = Math.floor(1000 + Math.random() * 9000);
  return `MG-2026-${random4}`;
}

interface DbErrorLike {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
}

function logAndFormatOrderDbError(
  stage: string,
  err: DbErrorLike | null | undefined,
  lang: "en" | "bn"
): string {
  console.error(`[POST /api/orders] ${stage} failed`, {
    code: err?.code,
    message: err?.message,
    details: err?.details,
    hint: err?.hint,
  });

  const code = err?.code ?? "";
  if (code === "42501") {
    return lang === "bn"
      ? "সার্ভারের ডাটাবেস অনুমতিজনিত সমস্যার কারণে অর্ডার সংরক্ষণ করা যায়নি। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।"
      : "Order could not be saved due to a database permission configuration issue. Please contact support.";
  }
  if (code === "PGRST205" || code === "42P01" || code === "42703") {
    return lang === "bn"
      ? "ডাটাবেস স্কিমা সম্পূর্ণ প্রস্তুত নয়। অনুগ্রহ করে অ্যাডমিনকে স্কিমা হালনাগাদ করতে বলুন।"
      : "Store database tables are not fully initialized yet. Please contact support.";
  }
  if (code === "23514") {
    return lang === "bn"
      ? "প্রদত্ত অর্ডারের তথ্যে একটি মান গ্রহণযোগ্য নয়। অনুগ্রহ করে তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।"
      : "One of the order fields failed validation constraints. Please check your details and try again.";
  }

  return lang === "bn"
    ? "দুঃখিত, এই মুহূর্তে অর্ডারটি সংরক্ষণ করা যায়নি। অনুগ্রহ করে একটু পর আবার চেষ্টা করুন।"
    : "We could not save your order right now. Please try again in a moment.";
}

export async function POST(request: Request) {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase admin client is not configured." },
      { status: 503 }
    );
  }

  let body: IncomingOrderBody;
  try {
    body = (await request.json()) as IncomingOrderBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const lang = body.lang === "bn" ? "bn" : "en";
  const customerName = (body.customerName ?? "").trim();
  const rawPhone = body.customerPhone ?? "";
  const customerPhone = normalizeBdPhone(rawPhone);
  const shippingAddress = (body.shippingAddress ?? "").trim();
  const deliveryZone = body.deliveryZone;
  const paymentMode = body.paymentMode ?? "cod";
  const items = Array.isArray(body.items) ? body.items : [];

  if (customerName.length < 2) {
    return NextResponse.json(
      {
        error:
          lang === "bn"
            ? "অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।"
            : "Please provide your full name.",
      },
      { status: 400 }
    );
  }

  if (!isValidBdPhone(rawPhone)) {
    return NextResponse.json(
      {
        error:
          lang === "bn"
            ? "সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন।"
            : "Please provide a valid 11-digit Bangladeshi mobile number.",
      },
      { status: 400 }
    );
  }

  if (shippingAddress.length < 8) {
    return NextResponse.json(
      {
        error:
          lang === "bn"
            ? "অনুগ্রহ করে সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন।"
            : "Please provide your full delivery address.",
      },
      { status: 400 }
    );
  }

  if (deliveryZone !== "dhaka" && deliveryZone !== "nationwide") {
    return NextResponse.json({ error: "Invalid delivery zone." }, { status: 400 });
  }

  if (items.length === 0) {
    return NextResponse.json({ error: "Order must include at least one item." }, { status: 400 });
  }

  const isManualWallet = paymentMode === "manual_wallet";
  const walletProvider: WalletProvider =
    body.walletProvider === "nagad" ? "nagad" : "bkash";
  const senderPhone = normalizeBdPhone(body.senderPhone ?? "");
  const trxId = (body.trxId ?? "").trim().toUpperCase();

  if (isManualWallet) {
    if (!isValidBdPhone(senderPhone)) {
      return NextResponse.json(
        {
          error:
            lang === "bn"
              ? "সঠিক ১১ সংখ্যার প্রেরক মোবাইল নম্বর দিন।"
              : "Please enter a valid 11-digit sender mobile number.",
        },
        { status: 400 }
      );
    }
    if (trxId.length < 4) {
      return NextResponse.json(
        {
          error:
            lang === "bn"
              ? "সঠিক ট্রানজেকশন আইডি (TrxID) লিখুন।"
              : "Please enter a valid Transaction ID (TrxID).",
        },
        { status: 400 }
      );
    }
  }

  // Optional authenticated customer user
  const sessionClient = await createServerSupabaseClient();
  const {
    data: { user: signedInUser },
  } = (await sessionClient?.auth.getUser()) ?? { data: { user: null } };

  // 1. Check blocked customer status
  const { data: existingCustomer, error: custLookupErr } = await admin
    .from("customers")
    .select("*")
    .eq("phone", customerPhone)
    .maybeSingle();

  if (custLookupErr) {
    return NextResponse.json(
      { error: logAndFormatOrderDbError("customer_lookup", custLookupErr, lang) },
      { status: 500 }
    );
  }

  if (existingCustomer?.is_blocked) {
    return NextResponse.json(
      {
        error:
          lang === "bn"
            ? "দুঃখিত, এই মোবাইল নম্বরটি থেকে বর্তমানে অনলাইন অর্ডার গ্রহণ করা হচ্ছে না। অনুগ্রহ করে আমাদের হটলাইনে যোগাযোগ করুন।"
            : "Sorry, online orders from this mobile number are currently restricted. Please contact our support hotline.",
      },
      { status: 403 }
    );
  }

  // 2. Authoritative delivery fees from store_settings
  const { data: settingsRow } = await admin
    .from("store_settings")
    .select("delivery_inside_dhaka, delivery_outside_dhaka")
    .eq("id", "default")
    .maybeSingle();

  const insideDhakaFee =
    settingsRow?.delivery_inside_dhaka ??
    DEFAULT_STORE_SETTINGS.dhaka_delivery_fee;
  const outsideDhakaFee =
    settingsRow?.delivery_outside_dhaka ??
    DEFAULT_STORE_SETTINGS.nationwide_delivery_fee;

  const deliveryFee =
    deliveryZone === "dhaka" ? insideDhakaFee : outsideDhakaFee;

  // 3. Reconcile variant prices & stock safely from DB when matched by SKU
  const skus = items.map((i) => i.sku).filter((s): s is string => Boolean(s));
  const variantMap = new Map<
    string,
    { id: string; price: number; regular_price: number; stock_qty: number }
  >();

  if (skus.length > 0) {
    const { data: dbVariants } = await admin
      .from("product_variants")
      .select("id, sku, price, regular_price, stock_qty")
      .in("sku", skus);

    for (const v of dbVariants ?? []) {
      variantMap.set(v.sku, v);
    }
  }

  const normalizedItems = items.map((item) => {
    const safeQty = Math.max(1, Math.min(20, Math.round(item.quantity || 1)));
    const dbVar = item.sku ? variantMap.get(item.sku) : undefined;
    const unitPrice = dbVar?.price ?? Math.max(0, Math.round(item.price));
    const regularPrice =
      dbVar?.regular_price ??
      Math.max(unitPrice, Math.round(item.regularPrice ?? unitPrice));
    return {
      ...item,
      quantity: safeQty,
      unitPrice,
      regularPrice,
      lineTotal: unitPrice * safeQty,
      dbVariant: dbVar,
    };
  });

  const subtotal = normalizedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const discountTotal = normalizedItems.reduce(
    (sum, i) => sum + Math.max(0, i.regularPrice - i.unitPrice) * i.quantity,
    0
  );

  // Server-side promo coupon validation (never trust client-calculated discounts)
  let appliedCouponCode: string | null = null;
  let couponDiscountAmount = 0;
  let couponIdToIncrement: { id: string; used_count: number } | null = null;

  if (body.couponCode && body.couponCode.trim().length > 0) {
    const couponCheck = await validateCouponOnServer(
      admin,
      body.couponCode,
      subtotal,
      lang
    );
    if (!couponCheck.ok) {
      return NextResponse.json(
        { error: couponCheck.error },
        { status: couponCheck.status }
      );
    }
    appliedCouponCode = couponCheck.coupon.code;
    couponDiscountAmount = couponCheck.discountAmount;
    couponIdToIncrement = {
      id: couponCheck.coupon.id,
      used_count: couponCheck.coupon.used_count,
    };
  }

  const totalAmount = Math.max(0, subtotal - couponDiscountAmount) + deliveryFee;

  const rawAdvance = Number(normalizeDigits(String(body.advanceAmount ?? deliveryFee)));
  const advancePaid = isManualWallet
    ? Math.min(
        totalAmount,
        Math.max(1, Number.isNaN(rawAdvance) ? deliveryFee : Math.round(rawAdvance))
      )
    : 0;
  const dueAmount = Math.max(0, totalAmount - advancePaid);

  const paymentMethod: PaymentMethod = isManualWallet ? walletProvider : "cod";
  const paymentStatus = isManualWallet ? "pending_verification" : "unpaid";

  // 4. Upsert customer
  let customerId: string;
  if (existingCustomer) {
    customerId = existingCustomer.id;
    const customerUpdate: Record<string, unknown> = {
      full_name: customerName,
      default_address: shippingAddress,
      total_orders: (existingCustomer.total_orders ?? 0) + 1,
      total_spent: (existingCustomer.total_spent ?? 0) + totalAmount,
      updated_at: new Date().toISOString(),
    };
    if (signedInUser && !existingCustomer.auth_user_id) {
      customerUpdate.auth_user_id = signedInUser.id;
      customerUpdate.email = existingCustomer.email || signedInUser.email || "";
    }
    const { error: updateCustErr } = await admin
      .from("customers")
      .update(customerUpdate)
      .eq("id", customerId);
    if (updateCustErr) {
      return NextResponse.json(
        { error: logAndFormatOrderDbError("customer_update", updateCustErr, lang) },
        { status: 500 }
      );
    }
  } else {
    const { data: insertedCust, error: insertCustErr } = await admin
      .from("customers")
      .insert({
        auth_user_id: signedInUser?.id ?? null,
        full_name: customerName,
        phone: customerPhone,
        email: signedInUser?.email ?? "",
        default_address: shippingAddress,
        total_orders: 1,
        total_spent: totalAmount,
        is_blocked: false,
      })
      .select("id")
      .single();

    if (insertCustErr || !insertedCust) {
      return NextResponse.json(
        { error: logAndFormatOrderDbError("customer_insert", insertCustErr, lang) },
        { status: 500 }
      );
    }
    customerId = insertedCust.id;
  }

  // 5. Insert Order (retry order_number collision once if needed)
  let orderNumber = generateOrderNumber();
  const orderPayload = {
    order_number: orderNumber,
    user_id: signedInUser?.id ?? null,
    customer_id: customerId,
    customer_name: customerName,
    customer_phone: customerPhone,
    delivery_zone: deliveryZone,
    delivery_address: shippingAddress,
    delivery_note: (body.deliveryNote ?? "").trim(),
    payment_method: paymentMethod,
    payment_status: paymentStatus,
    mobile_wallet: isManualWallet ? walletProvider : "",
    sender_number: isManualWallet ? senderPhone : "",
    transaction_id: isManualWallet ? trxId : "",
    subtotal,
    delivery_fee: deliveryFee,
    coupon_code: appliedCouponCode,
    discount_amount: couponDiscountAmount,
    advance_paid: advancePaid,
    total_amount: totalAmount,
    due_amount: dueAmount,
    order_status: "pending",
  };

  let { data: insertedOrder, error: orderErr } = await admin
    .from("orders")
    .insert(orderPayload)
    .select("*")
    .single();

  if (orderErr?.code === "23505") {
    orderNumber = generateOrderNumber();
    const retry = await admin
      .from("orders")
      .insert({ ...orderPayload, order_number: orderNumber })
      .select("*")
      .single();
    insertedOrder = retry.data;
    orderErr = retry.error;
  }

  if (orderErr || !insertedOrder) {
    return NextResponse.json(
      { error: logAndFormatOrderDbError("order_insert", orderErr, lang) },
      { status: 500 }
    );
  }

  // 6. Insert Order Items
  const itemRows = normalizedItems.map((item) => ({
    order_id: insertedOrder.id,
    product_id: item.productId,
    variant_id: item.dbVariant?.id ?? item.variantId ?? "",
    product_name_en: item.name_en,
    product_name_bn: item.name_bn ?? "",
    variant_label: item.variantLabel ?? "",
    sku: item.sku ?? "",
    image_url: item.image ?? "",
    unit_price: item.unitPrice,
    quantity: item.quantity,
    line_total: item.lineTotal,
  }));

  const { data: insertedItems, error: itemsErr } = await admin
    .from("order_items")
    .insert(itemRows)
    .select("*");

  if (itemsErr) {
    return NextResponse.json(
      { error: logAndFormatOrderDbError("order_items_insert", itemsErr, lang) },
      { status: 500 }
    );
  }

  // 7. Decrement variant stock safely & increment coupon usage
  for (const item of normalizedItems) {
    if (item.dbVariant) {
      const nextStock = Math.max(0, item.dbVariant.stock_qty - item.quantity);
      await admin
        .from("product_variants")
        .update({ stock_qty: nextStock })
        .eq("id", item.dbVariant.id);
    }
  }

  if (couponIdToIncrement) {
    await admin
      .from("coupons")
      .update({ used_count: couponIdToIncrement.used_count + 1 })
      .eq("id", couponIdToIncrement.id);
  }

  const mappedItems: OrderItem[] = (insertedItems ?? []).map((row) => ({
    id: row.id,
    order_id: row.order_id,
    product_id: row.product_id,
    variant_id: row.variant_id,
    sku: row.sku,
    product_name: row.product_name_en,
    product_name_bn: row.product_name_bn || undefined,
    product_image: row.image_url || undefined,
    variant_label: row.variant_label,
    quantity: row.quantity,
    unit_price: row.unit_price,
    line_total: row.line_total,
  }));

  const mappedOrder: Order = {
    id: insertedOrder.id,
    order_number: insertedOrder.order_number,
    customer_id: insertedOrder.customer_id,
    customer_name: insertedOrder.customer_name,
    customer_phone: insertedOrder.customer_phone,
    shipping_address: insertedOrder.delivery_address,
    delivery_zone: insertedOrder.delivery_zone,
    delivery_fee: insertedOrder.delivery_fee,
    delivery_note: insertedOrder.delivery_note || undefined,
    subtotal: insertedOrder.subtotal,
    discount_total: discountTotal,
    coupon_code: insertedOrder.coupon_code || undefined,
    discount_amount: insertedOrder.discount_amount ?? 0,
    grand_total: insertedOrder.total_amount,
    advance_paid: insertedOrder.advance_paid,
    due_on_delivery: insertedOrder.due_amount,
    payment_method: insertedOrder.payment_method,
    payment_verification_status: insertedOrder.payment_status,
    wallet_provider: insertedOrder.mobile_wallet || undefined,
    sender_phone: insertedOrder.sender_number || undefined,
    trx_id: insertedOrder.transaction_id || undefined,
    status: insertedOrder.order_status,
    items: mappedItems,
    created_at: insertedOrder.created_at,
  };

  after(async () => {
    await sendNewOrderAlert(mappedOrder);
  });

  return NextResponse.json({ order: mappedOrder }, { status: 201 });
}
