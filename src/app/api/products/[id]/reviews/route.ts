import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveProductId(
  admin: NonNullable<ReturnType<typeof createAdminSupabaseClient>>,
  rawId: string
): Promise<string | null> {
  if (UUID_REGEX.test(rawId)) {
    return rawId;
  }
  const { data } = await admin
    .from("products")
    .select("id")
    .eq("slug", rawId)
    .maybeSingle();
  return data?.id ?? null;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const admin = createAdminSupabaseClient();

  if (!admin) {
    return NextResponse.json({
      reviews: [],
      averageRating: 0,
      totalCount: 0,
    });
  }

  const productId = await resolveProductId(admin, id);
  if (!productId) {
    return NextResponse.json({
      reviews: [],
      averageRating: 0,
      totalCount: 0,
    });
  }

  const { data, error } = await admin
    .from("product_reviews")
    .select(
      "id, product_id, customer_name, rating, comment, is_verified_purchase, is_approved, created_at"
    )
    .eq("product_id", productId)
    .eq("is_approved", true)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const reviews = data ?? [];
  const totalCount = reviews.length;
  const sum = reviews.reduce((acc, row) => acc + Number(row.rating || 0), 0);
  const averageRating =
    totalCount > 0 ? Number((sum / totalCount).toFixed(1)) : 0;

  return NextResponse.json({
    reviews,
    averageRating,
    totalCount,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = createAdminSupabaseClient();
  const sessionClient = await createServerSupabaseClient();
  if (!admin || !sessionClient) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await sessionClient.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to submit a product review." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const productId = await resolveProductId(admin, id);
  if (!productId) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  let body: { rating?: number; comment?: string; lang?: "en" | "bn" };
  try {
    body = (await request.json()) as {
      rating?: number;
      comment?: string;
      lang?: "en" | "bn";
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const lang = body.lang === "bn" ? "bn" : "en";
  const rating = Math.round(Number(body.rating ?? 0));
  const comment = (body.comment ?? "").trim();

  if (rating < 1 || rating > 5) {
    return NextResponse.json(
      {
        error:
          lang === "bn"
            ? "অনুগ্রহ করে ১ থেকে ৫ স্টার রেটিং নির্বাচন করুন।"
            : "Please select a rating between 1 and 5 stars.",
      },
      { status: 400 }
    );
  }

  if (comment.length < 5 || comment.length > 1000) {
    return NextResponse.json(
      {
        error:
          lang === "bn"
            ? "অনুগ্রহ করে কমপক্ষে ৫ অক্ষরের একটি রিভিউ লিখুন।"
            : "Please write a review between 5 and 1000 characters.",
      },
      { status: 400 }
    );
  }

  // Block duplicate reviews per product per user
  const { data: existingReview } = await admin
    .from("product_reviews")
    .select("id")
    .eq("product_id", productId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingReview) {
    return NextResponse.json(
      {
        duplicate: true,
        error:
          lang === "bn"
            ? "আপনি ইতোমধ্যে এই পণ্যটিতে রিভিউ দিয়েছেন।"
            : "You have already reviewed this product.",
      },
      { status: 409 }
    );
  }

  const { data: customer } = await admin
    .from("customers")
    .select("full_name, phone")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  const customerName =
    customer?.full_name?.trim() ||
    String(user.user_metadata?.full_name ?? "").trim() ||
    user.email?.split("@")[0] ||
    "MeherGadget Customer";

  // Check if customer has purchased this product (not cancelled)
  let isVerifiedPurchase = false;
  const orderFilter = customer?.phone
    ? `user_id.eq.${user.id},customer_phone.eq.${customer.phone}`
    : `user_id.eq.${user.id}`;

  const { data: matchingOrders } = await admin
    .from("orders")
    .select("id, order_status, order_items(product_id)")
    .or(orderFilter)
    .neq("order_status", "cancelled");

  for (const ord of matchingOrders ?? []) {
    const items =
      (ord.order_items as Array<{ product_id: string }> | undefined) ?? [];
    if (items.some((item) => item.product_id === productId)) {
      isVerifiedPurchase = true;
      break;
    }
  }

  const { data: inserted, error: insertErr } = await admin
    .from("product_reviews")
    .insert({
      product_id: productId,
      user_id: user.id,
      customer_name: customerName,
      rating,
      comment,
      is_verified_purchase: isVerifiedPurchase,
      is_approved: true,
    })
    .select(
      "id, product_id, customer_name, rating, comment, is_verified_purchase, is_approved, created_at"
    )
    .single();

  if (insertErr || !inserted) {
    return NextResponse.json(
      { error: insertErr?.message || "Could not submit review." },
      { status: 500 }
    );
  }

  return NextResponse.json({ review: inserted }, { status: 201 });
}
