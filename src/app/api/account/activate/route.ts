import { NextResponse } from "next/server";
import { validateRealEmail } from "@/lib/emailValidation";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

function resolveOrigin(request: Request): string {
  const headerOrigin = request.headers.get("origin");
  if (headerOrigin && /^https?:\/\//i.test(headerOrigin)) {
    return headerOrigin.replace(/\/+$/, "");
  }
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  try {
    return new URL(request.url).origin;
  } catch {
    return (
      process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
    ).replace(/\/+$/, "");
  }
}

export async function POST(request: Request) {
  const admin = createAdminSupabaseClient();
  const publicClient = createPublicSupabaseClient();
  if (!admin || !publicClient) {
    return NextResponse.json(
      { error: "Supabase client is not configured." },
      { status: 503 }
    );
  }

  let body: {
    orderNumber?: string;
    email?: string;
    password?: string;
    lang?: "en" | "bn";
  };
  try {
    body = (await request.json()) as {
      orderNumber?: string;
      email?: string;
      password?: string;
      lang?: "en" | "bn";
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const lang = body.lang === "bn" ? "bn" : "en";
  const orderNumber = (body.orderNumber ?? "").trim().toUpperCase();
  const password = body.password ?? "";

  if (!orderNumber) {
    return NextResponse.json({ error: "Order number is required." }, { status: 400 });
  }

  const emailCheck = validateRealEmail(body.email ?? "", lang);
  if (!emailCheck.valid) {
    return NextResponse.json({ error: emailCheck.error }, { status: 400 });
  }
  const email = emailCheck.normalized;

  if (password.length < 6) {
    return NextResponse.json(
      {
        error:
          lang === "bn"
            ? "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।"
            : "Password must be at least 6 characters.",
      },
      { status: 400 }
    );
  }

  // 1. Find the completed order
  const { data: orderRow, error: orderErr } = await admin
    .from("orders")
    .select("id, order_number, user_id, customer_id, customer_name, customer_phone, delivery_address")
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (orderErr) {
    console.error("[POST /api/account/activate] order lookup failed", orderErr);
    return NextResponse.json(
      { error: "Could not verify order record." },
      { status: 500 }
    );
  }

  if (!orderRow) {
    return NextResponse.json(
      {
        error:
          lang === "bn"
            ? "অর্ডারটি খুঁজে পাওয়া যায়নি।"
            : "Order record not found.",
      },
      { status: 404 }
    );
  }

  if (orderRow.user_id) {
    return NextResponse.json(
      {
        ok: false,
        emailExists: true,
        error:
          lang === "bn"
            ? "এই অর্ডারটি ইতোমধ্যে একটি অ্যাকাউন্টের সাথে যুক্ত রয়েছে। অনুগ্রহ করে সাইন ইন করুন।"
            : "This order is already linked to an account. Please sign in.",
      },
      { status: 409 }
    );
  }

  // Check if customer phone already has an auth_user_id
  const { data: existingCust } = await admin
    .from("customers")
    .select("id, auth_user_id, email, default_address")
    .eq("phone", orderRow.customer_phone)
    .maybeSingle();

  if (existingCust?.auth_user_id) {
    return NextResponse.json(
      {
        ok: false,
        emailExists: true,
        error:
          lang === "bn"
            ? "এই মোবাইল নম্বরে ইতোমধ্যে একটি অ্যাকাউন্ট রয়েছে। অনুগ্রহ করে সাইন ইন করুন।"
            : "An account already exists for this mobile number. Please sign in.",
      },
      { status: 409 }
    );
  }

  // 2. Sign up via stateless public client so Supabase sends a real email verification link
  const origin = resolveOrigin(request);
  const { data: signUpData, error: signUpErr } =
    await publicClient.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=/account`,
        data: {
          full_name: orderRow.customer_name,
          phone: orderRow.customer_phone,
        },
      },
    });

  const duplicateFromIdentities =
    Boolean(signUpData.user) &&
    Array.isArray(signUpData.user?.identities) &&
    signUpData.user.identities.length === 0;

  const msg = (signUpErr?.message ?? "").toLowerCase();
  const isDuplicateEmail =
    duplicateFromIdentities ||
    signUpErr?.code === "email_exists" ||
    signUpErr?.code === "user_already_exists" ||
    msg.includes("already") ||
    msg.includes("exists") ||
    msg.includes("registered");

  if (isDuplicateEmail) {
    return NextResponse.json(
      {
        ok: false,
        emailExists: true,
        error:
          lang === "bn"
            ? "এই ইমেইলে আগেই একটি অ্যাকাউন্ট রয়েছে। অনুগ্রহ করে সাইন ইন করুন।"
            : "An account with this email already exists. Please sign in.",
      },
      { status: 409 }
    );
  }

  if (signUpErr || !signUpData.user) {
    console.error("[POST /api/account/activate] signUp failed", signUpErr);
    return NextResponse.json(
      {
        error:
          signUpErr?.message ||
          (lang === "bn"
            ? "অ্যাকাউন্ট সক্রিয় করা যায়নি।"
            : "Could not activate account."),
      },
      { status: 500 }
    );
  }

  const newUserId = signUpData.user.id;

  // 3. Link customer record
  if (existingCust) {
    await admin
      .from("customers")
      .update({
        auth_user_id: newUserId,
        email: existingCust.email || email,
        default_address:
          existingCust.default_address || orderRow.delivery_address,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingCust.id);
  } else {
    await admin.from("customers").insert({
      auth_user_id: newUserId,
      full_name: orderRow.customer_name,
      phone: orderRow.customer_phone,
      email,
      default_address: orderRow.delivery_address,
      total_orders: 1,
      total_spent: 0,
      is_blocked: false,
    });
  }

  // 4. Link this order and any prior guest orders with the same phone
  await admin
    .from("orders")
    .update({ user_id: newUserId })
    .eq("customer_phone", orderRow.customer_phone)
    .is("user_id", null);

  return NextResponse.json(
    { ok: true, requiresVerification: true, email },
    { status: 201 }
  );
}
